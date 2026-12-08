import { decode, encode } from '@emdzej/ikbus-protocol'
import { describe, expect, it } from 'vitest'
import { buildBMBTSoftButton, parseBMBTSoftButton } from '../../src/bmbt/buttons.js'

describe('BMBT soft buttons 0x47 (two data bytes, Wilhelm bmbt/47.md)', () => {
  it('decodes the Wilhelm INFO press / release frames', () => {
    const press = parseBMBTSoftButton(
      decode(new Uint8Array([0xf0, 0x05, 0xff, 0x47, 0x00, 0x38, 0x75])),
    )
    expect(press).toEqual({ button: 'INFO', state: 'PRESS', control: 0, rawByte: 0x38 })
    const release = parseBMBTSoftButton(
      decode(new Uint8Array([0xf0, 0x05, 0xff, 0x47, 0x00, 0xb8, 0xf5])),
    )
    expect(release.state).toBe('RELEASE')
  })

  it('decodes SELECT hold and keeps the control byte', () => {
    const evt = parseBMBTSoftButton(
      decode(new Uint8Array([0xf0, 0x05, 0xff, 0x47, 0x00, 0x4f, 0x02])),
    )
    expect(evt.button).toBe('SELECT')
    expect(evt.state).toBe('HOLD')
  })

  it('builds the two-byte form', () => {
    const built = buildBMBTSoftButton({ button: 'INFO', state: 'RELEASE' })
    expect(Array.from(encode(built))).toEqual([0xf0, 0x05, 0xff, 0x47, 0x00, 0xb8, 0xf5])
    const hot = parseBMBTSoftButton(
      decode(encode(buildBMBTSoftButton({ button: 'SELECT', control: 0x02 }))),
    )
    expect(hot.control).toBe(0x02)
  })
})
