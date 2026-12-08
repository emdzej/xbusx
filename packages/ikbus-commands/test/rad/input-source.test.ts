import { decode, encode } from '@emdzej/ikbus-protocol'
import { describe, expect, it } from 'vitest'
import {
  buildRADInputSource,
  parseRADInputSource,
  RAD_INPUT_SOURCE,
} from '../../src/rad/input-source.js'

describe('RAD Input Source 0x4E', () => {
  it('decodes Wilhelm "Set source TV" (3B 05 68 4E 01 00 19)', () => {
    const msg = decode(new Uint8Array([0x3b, 0x05, 0x68, 0x4e, 0x01, 0x00, 0x19]))
    expect(parseRADInputSource(msg)).toEqual({
      source: RAD_INPUT_SOURCE.TV,
      muteBackground: false,
      reserved: 0,
    })
  })

  it('decodes Wilhelm "Set source radio" (3B 05 68 4E 00 00 18)', () => {
    const msg = decode(new Uint8Array([0x3b, 0x05, 0x68, 0x4e, 0x00, 0x00, 0x18]))
    expect(parseRADInputSource(msg).source).toBe(RAD_INPUT_SOURCE.RADIO)
  })

  it('round-trips builder/parser', () => {
    const msg = buildRADInputSource({ inputSource: RAD_INPUT_SOURCE.TV })
    expect(parseRADInputSource(decode(encode(msg))).source).toBe(RAD_INPUT_SOURCE.TV)
  })

  it('decodes the navigation form (7F 05 68 4E 3C 00 60 = navigation, volume +3)', () => {
    const msg = decode(new Uint8Array([0x7f, 0x05, 0x68, 0x4e, 0x3c, 0x00, 0x60]))
    const parsed = parseRADInputSource(msg)
    expect(parsed.source).toBe(RAD_INPUT_SOURCE.NAVIGATION)
    expect(parsed.navigationVolume).toBe(3)
    expect(parsed.muteBackground).toBe(false)
  })

  it('builds the navigation form with negative volume and background mute', () => {
    const msg = buildRADInputSource({
      inputSource: RAD_INPUT_SOURCE.NAVIGATION,
      navigationVolume: -2,
      muteBackground: true,
    })
    expect(msg.source).toBe(0x7f)
    expect(Array.from(msg.payload)).toEqual([0x4e, 0x24, 0x80])
    expect(parseRADInputSource(decode(encode(msg))).navigationVolume).toBe(-2)
  })
})
