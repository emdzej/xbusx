import { describe, expect, it } from 'vitest'
import { WebSerialTransport } from '../src/web-serial-transport.js'

class MockReader {
  private queue: Array<{ value?: Uint8Array; done: boolean }> = []
  private waiters: Array<(v: { value?: Uint8Array; done: boolean }) => void> = []
  private cancelled = false

  push(value: Uint8Array): void {
    if (this.cancelled) return
    if (this.waiters.length > 0) {
      this.waiters.shift()?.({ value, done: false })
    } else {
      this.queue.push({ value, done: false })
    }
  }

  async read(): Promise<{ value?: Uint8Array; done: boolean }> {
    const next = this.queue.shift()
    if (next !== undefined) return next
    const failure = this.failures.shift()
    if (failure !== undefined) throw failure
    if (this.cancelled) return { done: true }
    return new Promise((resolve, reject) => {
      this.waiters.push(resolve)
      this.rejecters.set(resolve, reject)
    })
  }

  /** Error the pending (or next) read, as a parity or framing error does. */
  fail(err: Error): void {
    const waiter = this.waiters.shift()
    if (waiter) this.rejecters.get(waiter)?.(err)
    else this.failures.push(err)
  }
  private failures: Error[] = []
  private rejecters = new Map<
    (v: { value?: Uint8Array; done: boolean }) => void,
    (e: Error) => void
  >()

  async cancel(): Promise<void> {
    this.cancelled = true
    for (const w of this.waiters) w({ done: true })
    this.waiters = []
  }

  releaseLock(): void {
    /* no-op */
  }
}

class MockWriter {
  written: Uint8Array[] = []
  async write(bytes: Uint8Array): Promise<void> {
    this.written.push(bytes)
  }
  async close(): Promise<void> {
    /* no-op */
  }
  releaseLock(): void {
    /* no-op */
  }
}

function makeMockPort(): { port: SerialPort; reader: MockReader; writer: MockWriter } {
  const reader = new MockReader()
  const writer = new MockWriter()
  const port = {
    readable: { getReader: () => reader } as unknown as ReadableStream<Uint8Array>,
    writable: { getWriter: () => writer } as unknown as WritableStream<Uint8Array>,
    open: async (_opts: SerialOptions) => undefined,
    close: async () => undefined,
  } as unknown as SerialPort
  return { port, reader, writer }
}

describe('WebSerialTransport', () => {
  it('emits open + data + close events', async () => {
    const { port, reader } = makeMockPort()
    const transport = new WebSerialTransport({ port })

    const opens: undefined[] = []
    const datas: Uint8Array[] = []
    const closes: undefined[] = []
    transport.events.on('open', () => opens.push(undefined))
    transport.events.on('data', (d) => datas.push(d))
    transport.events.on('close', () => closes.push(undefined))

    await transport.open()
    expect(opens).toHaveLength(1)
    expect(transport.isOpen).toBe(true)

    reader.push(new Uint8Array([1, 2, 3]))
    await new Promise((r) => setTimeout(r, 0))
    expect(datas).toHaveLength(1)
    expect(datas[0]).toEqual(new Uint8Array([1, 2, 3]))

    await transport.close()
    expect(closes).toHaveLength(1)
    expect(transport.isOpen).toBe(false)
  })

  it('writes bytes through the writer', async () => {
    const { port, writer } = makeMockPort()
    const transport = new WebSerialTransport({ port })
    await transport.open()
    await transport.write(new Uint8Array([0xaa, 0xbb]))
    expect(writer.written).toEqual([new Uint8Array([0xaa, 0xbb])])
    await transport.close()
  })

  it('refuses writes before open', async () => {
    const { port } = makeMockPort()
    const transport = new WebSerialTransport({ port })
    await expect(transport.write(new Uint8Array([1]))).rejects.toThrow()
  })

  it('keeps reading after a parity error, on the fresh readable the port offers', async () => {
    // Web Serial: a non-fatal error (parity, framing) errors the current stream; port.readable is then a new one.
    const first = new MockReader()
    const second = new MockReader()
    const readers = [first, second]
    let readable: { getReader: () => MockReader } | null = {
      getReader: () => readers.shift() ?? second,
    }
    const writer = new MockWriter()
    const port = {
      get readable() {
        return readable
      },
      writable: { getWriter: () => writer },
      open: async () => undefined,
      close: async () => {
        readable = null
      },
    } as unknown as SerialPort
    const transport = new WebSerialTransport({ port })
    const datas: number[][] = []
    const errors: string[] = []
    transport.events.on('data', (d) => datas.push([...d]))
    transport.events.on('error', (e) => errors.push(e.message))
    await transport.open()

    first.push(new Uint8Array([0x01]))
    await new Promise((r) => setTimeout(r, 0))
    first.fail(new Error('ParityError'))
    await new Promise((r) => setTimeout(r, 0))
    second.push(new Uint8Array([0x02, 0x03]))
    await new Promise((r) => setTimeout(r, 0))

    expect(errors).toEqual(['ParityError'])
    expect(datas).toEqual([[0x01], [0x02, 0x03]])
    expect(transport.isOpen).toBe(true)
    await transport.close()
    expect(transport.isOpen).toBe(false)
  })

  it('stops reading when the port has no readable left (fatal error)', async () => {
    const reader = new MockReader()
    let readable: { getReader: () => MockReader } | null = { getReader: () => reader }
    const port = {
      get readable() {
        return readable
      },
      writable: { getWriter: () => new MockWriter() },
      open: async () => undefined,
      close: async () => undefined,
    } as unknown as SerialPort
    const transport = new WebSerialTransport({ port })
    const errors: string[] = []
    transport.events.on('error', (e) => errors.push(e.message))
    await transport.open()
    readable = null // e.g. the device was unplugged
    reader.fail(new Error('NetworkError'))
    await new Promise((r) => setTimeout(r, 0))
    expect(errors).toEqual(['NetworkError'])
    await transport.close()
  })

  it('is idempotent on open and close', async () => {
    const { port } = makeMockPort()
    const transport = new WebSerialTransport({ port })
    await transport.open()
    await transport.open()
    await transport.close()
    await transport.close()
    expect(transport.isOpen).toBe(false)
  })
})
