import { describe, expect, it } from 'vitest';
import { createWasi, OutputLimitExceeded, ProcExit } from './wasi.ts';

const enc = new TextEncoder();
const dec = new TextDecoder();

function setup(stdin = '', outputLimitBytes = 1000) {
  const memory = new WebAssembly.Memory({ initial: 1 });
  const wasi = createWasi({ stdin: enc.encode(stdin), outputLimitBytes });
  wasi.bindMemory(memory);
  const view = () => new DataView(memory.buffer);
  const bytes = () => new Uint8Array(memory.buffer);
  // Writes iovecs at 0 and data after them; returns the iovec count.
  const writeIovecs = (chunks: string[]): number => {
    let dataPtr = 100;
    chunks.forEach((chunk, i) => {
      const data = enc.encode(chunk);
      bytes().set(data, dataPtr);
      view().setUint32(i * 8, dataPtr, true);
      view().setUint32(i * 8 + 4, data.length, true);
      dataPtr += data.length;
    });
    return chunks.length;
  };
  return { wasi, view, bytes, writeIovecs };
}

describe('createWasi', () => {
  it('fd_write collects stdout across iovecs', () => {
    const { wasi, view, writeIovecs } = setup();
    const n = writeIovecs(['ab', 'c']);
    expect(wasi.imports.fd_write(1, 0, n, 500)).toBe(0);
    expect(view().getUint32(500, true)).toBe(3);
    expect(dec.decode(wasi.stdoutBytes())).toBe('abc');
  });

  it('fd_write fd 2 goes to stderr', () => {
    const { wasi, writeIovecs } = setup();
    const n = writeIovecs(['err']);
    expect(wasi.imports.fd_write(2, 0, n, 500)).toBe(0);
    expect(dec.decode(wasi.stderrBytes())).toBe('err');
    expect(wasi.stdoutBytes().length).toBe(0);
  });

  it('fd_write on an unknown fd returns EBADF', () => {
    const { wasi, writeIovecs } = setup();
    const n = writeIovecs(['x']);
    expect(wasi.imports.fd_write(5, 0, n, 500)).toBe(8);
  });

  it('output limit keeps exactly limit bytes', () => {
    const { wasi, writeIovecs } = setup('', 10);
    const n = writeIovecs(['abcdef']);
    expect(wasi.imports.fd_write(1, 0, n, 500)).toBe(0);
    expect(() => wasi.imports.fd_write(2, 0, n, 500)).toThrow(OutputLimitExceeded);
    expect(wasi.stdoutBytes().length + wasi.stderrBytes().length).toBe(10);
  });

  it('fd_read consumes stdin and then reports EOF', () => {
    const { wasi, view, bytes } = setup('hello');
    view().setUint32(0, 200, true);
    view().setUint32(4, 3, true);
    expect(wasi.imports.fd_read(0, 0, 1, 500)).toBe(0);
    expect(view().getUint32(500, true)).toBe(3);
    expect(dec.decode(bytes().slice(200, 203))).toBe('hel');
    expect(wasi.imports.fd_read(0, 0, 1, 500)).toBe(0);
    expect(view().getUint32(500, true)).toBe(2);
    expect(dec.decode(bytes().slice(200, 202))).toBe('lo');
    expect(wasi.imports.fd_read(0, 0, 1, 500)).toBe(0);
    expect(view().getUint32(500, true)).toBe(0);
  });

  it('fd_prestat_get returns EBADF so fopen fails', () => {
    const { wasi } = setup();
    expect(wasi.imports.fd_prestat_get(3, 500)).toBe(8);
  });

  it('fd_fdstat_get describes stdio as character devices', () => {
    const { wasi, view } = setup();
    expect(wasi.imports.fd_fdstat_get(1, 500)).toBe(0);
    expect(view().getUint8(500)).toBe(2);
    expect(view().getBigUint64(508, true)).toBe(0xffffffffffffffffn);
    expect(wasi.imports.fd_fdstat_get(7, 500)).toBe(8);
  });

  it('args and environ expose argv ["main"] and no variables', () => {
    const { wasi, view, bytes } = setup();
    expect(wasi.imports.args_sizes_get(500, 504)).toBe(0);
    expect(view().getUint32(500, true)).toBe(1);
    expect(view().getUint32(504, true)).toBe(5);
    expect(wasi.imports.args_get(600, 700)).toBe(0);
    expect(view().getUint32(600, true)).toBe(700);
    expect(dec.decode(bytes().slice(700, 704))).toBe('main');
    expect(wasi.imports.environ_sizes_get(500, 504)).toBe(0);
    expect(view().getUint32(500, true)).toBe(0);
  });

  it('proc_exit throws ProcExit with the code', () => {
    const { wasi } = setup();
    try {
      wasi.imports.proc_exit(7);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ProcExit);
      expect((e as ProcExit).code).toBe(7);
    }
  });

  it('clock_time_get writes a positive u64', () => {
    const { wasi, view } = setup();
    expect(wasi.imports.clock_time_get(0, 1n, 500)).toBe(0);
    expect(view().getBigUint64(500, true)).toBeGreaterThan(0n);
  });

  it('random_get fills the buffer', () => {
    const { wasi, bytes } = setup();
    expect(wasi.imports.random_get(500, 32)).toBe(0);
    expect(bytes().slice(500, 532).some((b) => b !== 0)).toBe(true);
  });
});
