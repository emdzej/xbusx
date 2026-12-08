import { describe, expect, it } from 'vitest'
import { FrameStream } from '../src/stream.js'

describe('FrameStream', () => {
  it('decodes a whole frame from one feed', () => {
    const stream = new FrameStream()
    const frames = stream.feed(new Uint8Array([0x80, 0x04, 0xbf, 0x11, 0x00, 0x2a]))
    expect(frames).toHaveLength(1)
    expect(frames[0]!.source).toBe(0x80)
  })

  it('handles a frame split across multiple feeds', () => {
    const stream = new FrameStream()
    expect(stream.feed(new Uint8Array([0x80, 0x04]))).toHaveLength(0)
    expect(stream.feed(new Uint8Array([0xbf, 0x11]))).toHaveLength(0)
    const frames = stream.feed(new Uint8Array([0x00, 0x2a]))
    expect(frames).toHaveLength(1)
    expect(frames[0]!.source).toBe(0x80)
  })

  it('decodes back-to-back frames', () => {
    const stream = new FrameStream()
    const data = new Uint8Array([
      0x80, 0x04, 0xbf, 0x11, 0x00, 0x2a, 0x80, 0x04, 0xbf, 0x11, 0x03, 0x29,
    ])
    const frames = stream.feed(data)
    expect(frames).toHaveLength(2)
    expect(frames[0]!.payload[1]).toBe(0x00)
    expect(frames[1]!.payload[1]).toBe(0x03)
  })

  it('resyncs after garbage prefix bytes', () => {
    const stream = new FrameStream()
    const data = new Uint8Array([0xff, 0xee, 0xdd, 0x80, 0x04, 0xbf, 0x11, 0x00, 0x2a])
    const frames = stream.feed(data)
    expect(frames).toHaveLength(1)
    expect(frames[0]!.source).toBe(0x80)
  })

  it('skips a frame with bad checksum and recovers at the next valid one', () => {
    const stream = new FrameStream()
    const data = new Uint8Array([
      0x80, 0x04, 0xbf, 0x11, 0x00, 0xff, 0x80, 0x04, 0xbf, 0x11, 0x03, 0x29,
    ])
    const frames = stream.feed(data)
    expect(frames).toHaveLength(1)
    expect(frames[0]!.payload[1]).toBe(0x03)
  })

  it('rejects frames whose LEN implies oversize during streaming', () => {
    const stream = new FrameStream()
    // 0xff LEN would imply a 257-byte frame — must slide and resync.
    const data = new Uint8Array([0x80, 0xff, 0x80, 0x04, 0xbf, 0x11, 0x00, 0x2a])
    const frames = stream.feed(data)
    expect(frames).toHaveLength(1)
  })

  // A TV module EEPROM read (id 0x3C): the echo of our request, then the module's reply, whose payload
  // holds a frame-shaped run (`0A 0A 00 … 00`). Web Serial hands bytes over in pieces; scanning ahead into an
  // incomplete frame used to accept that run as a frame and lose the real reply.
  const echo = [0x3f, 0x08, 0xed, 0x06, 0x03, 0x00, 0x00, 0x3c, 0x14, 0xf7]
  const reply = [
    0xed, 0x17, 0x3f, 0xa0, 0x0a, 0x0a, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x03, 0x67,
  ]
  const route = (f: { source: number; destination: number }) =>
    `${f.source.toString(16)}>${f.destination.toString(16)}`

  it('keeps a reply fed byte by byte whose payload looks like a frame', () => {
    const stream = new FrameStream()
    const got = [...echo, ...reply].flatMap((b, i) => stream.feed(new Uint8Array([b]), i))
    expect(got.map(route)).toEqual(['3f>ed', 'ed>3f'])
    expect(got[1]!.payload).toHaveLength(21)
    expect(stream.pendingByteCount).toBe(0)
  })

  it('keeps the same reply whatever the chunking', () => {
    const bytes = [...echo, ...reply]
    for (let seed = 1; seed <= 50; seed++) {
      const stream = new FrameStream()
      const got = []
      let x = seed
      for (let i = 0; i < bytes.length; ) {
        x = (x * 1103515245 + 12345) & 0x7fffffff
        const n = 1 + (x % 7)
        got.push(...stream.feed(new Uint8Array(bytes.slice(i, i + n)), i))
        i += n
      }
      expect(got.map(route)).toEqual(['3f>ed', 'ed>3f'])
    }
  })

  it('resyncs when a complete candidate has a bad XOR, even with a plausible LEN', () => {
    const stream = new FrameStream()
    // 0x12 0x05 reads as a 7-byte frame; its XOR fails once complete, and the real frame follows.
    const data = [0x12, 0x05, 0x80, 0x04, 0xbf, 0x11, 0x00, 0x2a]
    const got = data.flatMap((b, i) => stream.feed(new Uint8Array([b]), i))
    expect(got.map(route)).toEqual(['80>bf'])
  })

  it('flushes the buffer after idle timeout', () => {
    const stream = new FrameStream({ idleTimeoutMs: 71 })
    stream.feed(new Uint8Array([0x80, 0x04, 0xbf]), 1000)
    expect(stream.pendingByteCount).toBe(3)
    expect(stream.tickTimeout(1072)).toBe(true)
    expect(stream.pendingByteCount).toBe(0)
  })

  it('does not flush before the idle timeout', () => {
    const stream = new FrameStream({ idleTimeoutMs: 71 })
    stream.feed(new Uint8Array([0x80, 0x04, 0xbf]), 1000)
    expect(stream.tickTimeout(1050)).toBe(false)
    expect(stream.pendingByteCount).toBe(3)
  })

  it('reset clears the buffer', () => {
    const stream = new FrameStream()
    stream.feed(new Uint8Array([0x80, 0x04]))
    expect(stream.pendingByteCount).toBe(2)
    stream.reset()
    expect(stream.pendingByteCount).toBe(0)
  })
})
