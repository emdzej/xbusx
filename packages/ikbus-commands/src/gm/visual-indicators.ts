import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { assertCommand, assertPayloadLength, makeMessage } from '../internal.js'

export const CMD_VISUAL_INDICATORS = 0x76

/**
 * `0x76` visual indicators — GM → global broadcast; the LCM drives the lamps.
 *
 * Bits per Wilhelm `gm/76.md:28–66` (at `7fa1b69`).  Earlier revisions (and this
 * codec) read `0x01` as hazards, `0x02` as turn signals and `0x80` as unknown;
 * the current page defines `0x41` (bits 0 and 6 together) as the crash state,
 * `0x02` as the warning lights (exterior turn lamps flashing together, as used
 * for lock acknowledgement) and `0x80` as the DWA optical alarm.
 */
export interface VisualIndicators {
  /** `0x41` — the GM's processed crash state (both bits set). */
  crashState: boolean
  /** `0x02` — flash the exterior turn lamps together. */
  warningLights: boolean
  /** `0x04` — flash low beams (DWA optical alarm). */
  lowBeams: boolean
  /** `0x08` — flash high beams (DWA optical alarm). */
  highBeams: boolean
  /** `0x80` — DWA optical alarm active. */
  dwaAlarmActive: boolean
  /** Raw byte, for bits outside the documented set. */
  rawByte: number
}

export const VISUAL_INDICATOR_BITS = {
  CRASH_STATE: 0x41,
  WARNING_LIGHTS: 0x02,
  LOW_BEAMS: 0x04,
  HIGH_BEAMS: 0x08,
  DWA_ALARM_ACTIVE: 0x80,
} as const

/** Parse a `0x76` visual-indicators frame. */
export function parseVisualIndicators(message: IKBusMessage): VisualIndicators {
  assertCommand(message, CMD_VISUAL_INDICATORS)
  assertPayloadLength(message, 2)
  const byte = message.payload[1]!
  return {
    crashState: (byte & VISUAL_INDICATOR_BITS.CRASH_STATE) === VISUAL_INDICATOR_BITS.CRASH_STATE,
    warningLights: (byte & VISUAL_INDICATOR_BITS.WARNING_LIGHTS) !== 0,
    lowBeams: (byte & VISUAL_INDICATOR_BITS.LOW_BEAMS) !== 0,
    highBeams: (byte & VISUAL_INDICATOR_BITS.HIGH_BEAMS) !== 0,
    dwaAlarmActive: (byte & VISUAL_INDICATOR_BITS.DWA_ALARM_ACTIVE) !== 0,
    rawByte: byte,
  }
}

export interface BuildVisualIndicatorsArgs extends Partial<Omit<VisualIndicators, 'rawByte'>> {
  source?: DeviceAddress
  destination?: DeviceAddress
}

/** Build a `0x76` visual-indicators frame.  All flags clear = "stop" (`0x00`). */
export function buildVisualIndicators(args: BuildVisualIndicatorsArgs = {}): IKBusMessage {
  const byte =
    (args.crashState ? VISUAL_INDICATOR_BITS.CRASH_STATE : 0) |
    (args.warningLights ? VISUAL_INDICATOR_BITS.WARNING_LIGHTS : 0) |
    (args.lowBeams ? VISUAL_INDICATOR_BITS.LOW_BEAMS : 0) |
    (args.highBeams ? VISUAL_INDICATOR_BITS.HIGH_BEAMS : 0) |
    (args.dwaAlarmActive ? VISUAL_INDICATOR_BITS.DWA_ALARM_ACTIVE : 0)
  return makeMessage(args.source ?? DEVICE_ADDRESSES.GM, args.destination ?? DEVICE_ADDRESSES.GLO, [
    CMD_VISUAL_INDICATORS,
    byte,
  ])
}
