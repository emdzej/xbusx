import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { CommandPayloadError } from '../errors.js'
import { assertCommand, assertMinPayloadLength, makeMessage } from '../internal.js'

export const CMD_RAD_TONE_SELECT = 0x37

/**
 * `0x37` Radio Tone/Select — radio loads the Tone (EQ) or Select
 * (playback options) menu on the GT.
 *
 * Byte 1 (Wilhelm `rad/37.md:39–114`, at `7fa1b69`):
 *
 *   bits 7–6  FUNCTION   `0x00` Select · `0x40` Select (BM23: the GT takes the
 *                        source from the `0x23` layout) · `0x80` Tone Set ·
 *                        `0xC0` Tone (cursor update)
 *   bits 5–4  ROW_INDEX  row A..D
 *   bits 3–2  SOURCE     `0x04` tuner · `0x08` tape · `0x0C` CDC (not BM23)
 *   bit  0    ROW_ACTIVE row drawn as pressed (not BM23)
 *
 * Tone Set appends bass, treble, fader and balance bytes.
 *
 * Earlier Wilhelm revisions called `0x00` "NG Select" and `0x40` "legacy
 * Select", and gave SOURCE as bit 3 only plus a 3-bit OPTS field; the old
 * names are kept below as deprecated aliases.
 *
 * Direction Radio (`0x68`) → GT (`0x3B`).
 */
export const RAD_TONE_SELECT_FUNCTION = {
  SELECT: 0x00,
  SELECT_BM23: 0x40,
  TONE_SET: 0x80,
  TONE: 0xc0,
  /** @deprecated Same value as `SELECT` (Wilhelm's old "NG Select" name). */
  SELECT_NG: 0x00,
} as const

export const RAD_TONE_SELECT_SOURCE = {
  TUNER: 0x04,
  TAPE: 0x08,
  CDC: 0x0c,
} as const

export const RAD_TONE_SELECT_FUNCTION_MASK = 0xc0
export const RAD_TONE_SELECT_ROW_MASK = 0x30
export const RAD_TONE_SELECT_SOURCE_MASK = 0x0c
export const RAD_TONE_SELECT_ROW_ACTIVE_MASK = 0x01
/** @deprecated The old OPTS field overlapped SOURCE; use `RAD_TONE_SELECT_ROW_ACTIVE_MASK`. */
export const RAD_TONE_SELECT_OPTS_MASK = 0x07

export interface RADToneSelect {
  /** First payload byte (`payload[1]`).  High 2 bits = FUNCTION. */
  controlByte: number
  /** FUNCTION sub-field. */
  function: number
  /**
   * Trailing bytes after the control byte.  Empty for short frames,
   * 3-byte BCD-packed tone values for `TONE_SET`.
   */
  extra: Uint8Array
}

export function parseRADToneSelect(message: IKBusMessage): RADToneSelect {
  assertCommand(message, CMD_RAD_TONE_SELECT)
  assertMinPayloadLength(message, 2)
  const controlByte = message.payload[1]!
  return {
    controlByte,
    function: controlByte & RAD_TONE_SELECT_FUNCTION_MASK,
    extra: message.payload.slice(2),
  }
}

export interface BuildRADToneSelectArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  controlByte: number
  extra?: ReadonlyArray<number> | Uint8Array
}

export function buildRADToneSelect(args: BuildRADToneSelectArgs): IKBusMessage {
  if (args.controlByte < 0 || args.controlByte > 0xff) {
    throw new CommandPayloadError(
      `controlByte 0x${args.controlByte.toString(16)} out of byte range`,
    )
  }
  const extra = args.extra ? Array.from(args.extra) : []
  for (const b of extra) {
    if (b < 0 || b > 0xff) {
      throw new CommandPayloadError(`extra byte 0x${b.toString(16)} out of byte range`)
    }
  }
  return makeMessage(args.source ?? DEVICE_ADDRESSES.RAD, args.destination ?? DEVICE_ADDRESSES.GT, [
    CMD_RAD_TONE_SELECT,
    args.controlByte & 0xff,
    ...extra,
  ])
}
