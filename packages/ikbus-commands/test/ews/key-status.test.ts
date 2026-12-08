import { DEVICE_ADDRESSES, decode, encode } from '@emdzej/ikbus-protocol'
import { describe, expect, it } from 'vitest'
import { buildKeyStatusRequest, parseKeyStatus } from '../../src/ews/key-status.js'

describe('EWS immobiliser status 0x74 (Wilhelm ews/74.md)', () => {
  it('decodes no key', () => {
    const s = parseKeyStatus(decode(new Uint8Array([0x44, 0x05, 0xbf, 0x74, 0x00, 0xff, 0x75])))
    expect(s.validKeyDetected).toBe(false)
    expect(s.immobilisationDeactivated).toBe(false)
    expect(s.keyNumber).toBeUndefined()
  })

  it('decodes valid key + deactivated, key 1', () => {
    const s = parseKeyStatus(decode(new Uint8Array([0x44, 0x05, 0xbf, 0x74, 0x05, 0x01, 0x8e])))
    expect(s.validKeyDetected).toBe(true)
    expect(s.immobilisationDeactivated).toBe(true)
    expect(s.keyNumber).toBe(1)
  })
})

describe('EWS immobiliser status request 0x73 (Wilhelm ews/73.md)', () => {
  it('builds the GM frame 00 06 44 73 00 00 80 B1', () => {
    const msg = buildKeyStatusRequest({ source: DEVICE_ADDRESSES.GM })
    expect(Array.from(encode(msg))).toEqual([0x00, 0x06, 0x44, 0x73, 0x00, 0x00, 0x80, 0xb1])
  })
})
