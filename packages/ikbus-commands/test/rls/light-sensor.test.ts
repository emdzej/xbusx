import { decode, encode } from '@emdzej/ikbus-protocol'
import { describe, expect, it } from 'vitest'
import {
  buildLightSensor,
  LIGHT_BRIGHTNESS_LEVELS,
  parseLightSensor,
} from '../../src/rls/light-sensor.js'

describe('parseLightSensor (Wilhelm rls/59.md at 7fa1b69)', () => {
  it('decodes brightest, lights off', () => {
    // E8 05 D0 59 50 00 34
    const s = parseLightSensor(decode(new Uint8Array([0xe8, 0x05, 0xd0, 0x59, 0x50, 0x00, 0x34])))
    expect(s.brightnessLevel).toBe(5)
    expect(s.lightsOn).toBe(false)
    expect(s.sensorFault).toBe(false)
    expect(s.reasons).toEqual([])
  })

  it('decodes medium, lights on in darkness', () => {
    // E8 05 D0 59 31 02 57
    const s = parseLightSensor(decode(new Uint8Array([0xe8, 0x05, 0xd0, 0x59, 0x31, 0x02, 0x57])))
    expect(s.brightnessLevel).toBe(LIGHT_BRIGHTNESS_LEVELS.MEDIUM >> 4)
    expect(s.lightsOn).toBe(true)
    expect(s.reasons).toEqual(['DARKNESS'])
  })

  it('reads the sensor-fault bit', () => {
    const s = parseLightSensor(
      decode(encode(buildLightSensor({ brightnessLevel: 1, sensorFault: true }))),
    )
    expect(s.brightnessLevel).toBe(1)
    expect(s.sensorFault).toBe(true)
    expect(s.lightsOn).toBe(false)
  })
})

describe('buildLightSensor', () => {
  it('round-trips level, light request and reasons', () => {
    const built = buildLightSensor({ brightnessLevel: 1, lightsOn: true, reasons: ['TWILIGHT'] })
    expect(Array.from(encode(built))).toEqual([0xe8, 0x05, 0xd0, 0x59, 0x11, 0x01, 0x74])
  })
})
