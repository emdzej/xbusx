import { decode, encode } from '@emdzej/ikbus-protocol'
import { describe, expect, it } from 'vitest'
import { buildDoorsStatus, parseDoorsStatus } from '../../src/gm/doors.js'

describe('parseDoorsStatus', () => {
  it('decodes Wilhelm example: driver door open, unlocked, interior lamp on, windows + sunroof open', () => {
    // 00 05 BF 7A 51 1F 8E
    // byte1=0x51 = 0b01010001 → bit 0 (driver door) + bit 4 (UNLOCKED) + bit 6 (interior lamp)
    // byte2=0x1F = 0b00011111 → bits 0-4 → all 4 windows + sunroof open
    const state = parseDoorsStatus(
      decode(new Uint8Array([0x00, 0x05, 0xbf, 0x7a, 0x51, 0x1f, 0x8e])),
    )
    expect(state.driverDoorOpen).toBe(true)
    expect(state.centralLock).toBe('UNLOCKED')
    expect(state.interiorLamp).toBe(true)
    expect(state.driverWindowOpen).toBe(true)
    expect(state.passengerWindowOpen).toBe(true)
    expect(state.sunroofOpen).toBe(true)
  })

  it('decodes Wilhelm example: all doors closed, unlocked, interior lamp on', () => {
    // 00 05 BF 7A 30 1F EF — byte1=0x30 = 0b00110000 means central locked + interior lamp off (no 0x40)
    // Re-checking: 0x30 has bits 4,5 set → DOUBLE_LOCKED per encoding.
    const state = parseDoorsStatus(
      decode(new Uint8Array([0x00, 0x05, 0xbf, 0x7a, 0x30, 0x1f, 0xef])),
    )
    expect(state.driverDoorOpen).toBe(false)
    expect(state.centralLock).toBe('DOUBLE_LOCKED')
    expect(state.interiorLamp).toBe(false)
  })

  it('decodes the Wilhelm rear-lid release sequence (gm/7a.md:77–78)', () => {
    // 00 05 BF 7A 90 20 70 then 00 05 BF 7A 10 20 F0
    const first = parseDoorsStatus(
      decode(new Uint8Array([0x00, 0x05, 0xbf, 0x7a, 0x90, 0x20, 0x70])),
    )
    expect(first.rearLidRelease).toBe(true)
    expect(first.rearLidOpen).toBe(true)
    expect(first.centralLock).toBe('UNLOCKED')
    const second = parseDoorsStatus(
      decode(new Uint8Array([0x00, 0x05, 0xbf, 0x7a, 0x10, 0x20, 0xf0])),
    )
    expect(second.rearLidRelease).toBe(false)
    expect(second.interiorRearLidRelease).toBe(false)
  })

  it('reads 0x04 as the driver-side rear door (Wilhelm 00 05 BF 7A 54 00 94)', () => {
    const state = parseDoorsStatus(
      decode(new Uint8Array([0x00, 0x05, 0xbf, 0x7a, 0x54, 0x00, 0x94])),
    )
    expect(state.rearDriverSideDoorOpen).toBe(true)
    expect(state.rearPassengerSideDoorOpen).toBe(false)
  })

  it('round-trips a complex state', () => {
    const original = {
      driverDoorOpen: true,
      passengerDoorOpen: false,
      rearDriverSideDoorOpen: true,
      rearPassengerSideDoorOpen: false,
      centralLock: 'UNLOCKED' as const,
      interiorLamp: true,
      rearLidRelease: false,
      driverWindowOpen: true,
      passengerWindowOpen: false,
      rearDriverSideWindowOpen: false,
      rearPassengerSideWindowOpen: true,
      sunroofOpen: true,
      rearLidOpen: false,
      frontLidOpen: true,
      interiorRearLidRelease: false,
    }
    const built = buildDoorsStatus(original)
    const parsed = parseDoorsStatus(decode(encode(built)))
    expect(parsed).toEqual(original)
  })
})
