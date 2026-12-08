import { decode, encode } from '@emdzej/ikbus-protocol'
import { describe, expect, it } from 'vitest'
import { buildTelStatus, parseTelStatus, TEL_STATUS_BITS } from '../../src/tel/status.js'

describe('TEL status 0x2C', () => {
  it('decodes the BlueBus composite 0x35 (power + establishing + handsfree + on-call)', () => {
    const built = buildTelStatus({
      power: true,
      establishingCall: true,
      handsfree: true,
      onCall: true,
    })
    expect(built.payload[1]).toBe(0x35)
    const s = parseTelStatus(decode(encode(built)))
    expect(s.handsfree && s.establishingCall && s.power && s.onCall).toBe(true)
    expect(s.phoneMenu || s.screenLocked || s.adapterInstalled || s.noNetwork).toBe(false)
  })

  it('reads the bits Wilhelm names at 7fa1b69 (tel/2c.md:17–26)', () => {
    const byte =
      TEL_STATUS_BITS.PHONE_MENU |
      TEL_STATUS_BITS.SCREEN_LOCKED |
      TEL_STATUS_BITS.ADAPTER_STATE |
      TEL_STATUS_BITS.NO_NETWORK
    expect(byte).toBe(0xca)
    const s = parseTelStatus(
      decode(
        encode(
          buildTelStatus({
            phoneMenu: true,
            screenLocked: true,
            adapterInstalled: true,
            noNetwork: true,
          }),
        ),
      ),
    )
    expect(s.rawByte).toBe(0xca)
    expect([s.phoneMenu, s.screenLocked, s.adapterInstalled, s.noNetwork]).toEqual([
      true,
      true,
      true,
      true,
    ])
  })
})
