import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { assertCommand, assertPayloadLength, makeMessage } from '../internal.js'

export const CMD_RLS_LIGHT_SENSOR = 0x59

/**
 * Brightness-level values in byte 1 bits 6–4 (Wilhelm `rls/59.md:39–47`, at
 * `7fa1b69`): `0x10` darkest … `0x50` brightest.  Earlier Wilhelm revisions
 * listed `0x10`–`0x60` without a direction and this codec read `0x10` as
 * brightest; the current page reverses that.
 */
export const LIGHT_BRIGHTNESS_LEVELS = {
  DARKEST: 0x10,
  DARK: 0x20,
  MEDIUM: 0x30,
  BRIGHT: 0x40,
  BRIGHTEST: 0x50,
} as const

/** Reason flags in byte 2 (`0b0001_1111` mask). */
export const LIGHT_REASON_BITS = {
  TWILIGHT: 0x01,
  DARKNESS: 0x02,
  RAIN: 0x04,
  TUNNEL: 0x08,
  GARAGE: 0x10,
} as const

export type LightReason = keyof typeof LIGHT_REASON_BITS

export interface LightSensorState {
  /** Ambient brightness level, byte 1 bits 6–4: 1 = darkest … 5 = brightest
   *  (0 = not set).  Thresholds are coding-dependent. */
  brightnessLevel: number
  /** Byte 1 bit 0: automatic-light request (parking + low beam on). */
  lightsOn: boolean
  /** Byte 1 bit 1: RLS sensor fault / failsafe. */
  sensorFault: boolean
  /** All triggering reason flags currently set. */
  reasons: ReadonlyArray<LightReason>
  rawByte1: number
  rawByte2: number
}

/** Parse a `0x59` light-sensor status frame (RLS → LCM). */
export function parseLightSensor(message: IKBusMessage): LightSensorState {
  assertCommand(message, CMD_RLS_LIGHT_SENSOR)
  assertPayloadLength(message, 3)
  const b1 = message.payload[1]!
  const b2 = message.payload[2]!
  const brightnessLevel = (b1 & 0x70) >> 4
  const reasons: LightReason[] = []
  for (const [name, bits] of Object.entries(LIGHT_REASON_BITS)) {
    if ((b2 & bits) !== 0) reasons.push(name as LightReason)
  }
  return {
    brightnessLevel,
    lightsOn: (b1 & 0x01) !== 0,
    sensorFault: (b1 & 0x02) !== 0,
    reasons,
    rawByte1: b1,
    rawByte2: b2,
  }
}

export interface BuildLightSensorArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  /** 1 (darkest) .. 5 (brightest); 0..7 accepted.  Defaults to 5 (brightest). */
  brightnessLevel?: number
  lightsOn?: boolean
  sensorFault?: boolean
  reasons?: ReadonlyArray<LightReason>
}

/** Build a `0x59` light-sensor frame.  Defaults source to RLS, dest to LCM. */
export function buildLightSensor(args: BuildLightSensorArgs = {}): IKBusMessage {
  const level = Math.max(0, Math.min(7, Math.round(args.brightnessLevel ?? 5)))
  const b1 = (level << 4) | (args.sensorFault ? 0x02 : 0) | (args.lightsOn ? 0x01 : 0)
  const b2 = (args.reasons ?? []).reduce((acc, r) => acc | LIGHT_REASON_BITS[r], 0)
  return makeMessage(
    args.source ?? DEVICE_ADDRESSES.RLS,
    args.destination ?? DEVICE_ADDRESSES.LCM,
    [CMD_RLS_LIGHT_SENSOR, b1, b2],
  )
}
