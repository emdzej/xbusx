import { decode, encode } from '@emdzej/ikbus-protocol'
import { describe, expect, it } from 'vitest'
import { buildRemoteKey, parseRemoteKey } from '../../src/gm/remote-key.js'
import { buildVisualIndicators, parseVisualIndicators } from '../../src/gm/visual-indicators.js'

describe('GM visual indicators 0x76 (Wilhelm gm/76.md at 7fa1b69)', () => {
  it('decodes warning lights and the DWA alarm', () => {
    const w = parseVisualIndicators(decode(new Uint8Array([0x00, 0x04, 0xbf, 0x76, 0x02, 0xcf])))
    expect(w.warningLights).toBe(true)
    expect(w.dwaAlarmActive).toBe(false)
    const a = parseVisualIndicators(decode(new Uint8Array([0x00, 0x04, 0xbf, 0x76, 0x82, 0x4f])))
    expect(a.dwaAlarmActive).toBe(true)
    expect(a.warningLights).toBe(true)
  })

  it('treats 0x41 as one crash-state value', () => {
    expect(
      parseVisualIndicators(decode(encode(buildVisualIndicators({ crashState: true })))).rawByte,
    ).toBe(0x41)
    const half = parseVisualIndicators(decode(new Uint8Array([0x00, 0x04, 0xbf, 0x76, 0x01, 0xcc])))
    expect(half.crashState).toBe(false)
  })
})

describe('GM remote key 0x72 (Wilhelm gm/72.md)', () => {
  it('decodes lock, key 1, battery low', () => {
    const e = parseRemoteKey(decode(new Uint8Array([0x00, 0x04, 0xbf, 0x72, 0x13, 0xda])))
    expect(e).toEqual({ action: 'LOCK', rawNibble: 1, keyId: 1, keyBatteryLow: true })
  })

  it('round-trips boot with key 3', () => {
    const e = parseRemoteKey(decode(encode(buildRemoteKey({ action: 'BOOT', keyId: 3 }))))
    expect(e).toEqual({ action: 'BOOT', rawNibble: 4, keyId: 3, keyBatteryLow: false })
  })
})
