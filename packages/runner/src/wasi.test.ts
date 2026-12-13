import { describe, expect, it, vi } from 'vitest';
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

  it('gives the program one folder, the one in memory', () => {
    const { wasi, view, bytes } = setup();
    expect(wasi.imports.fd_prestat_get(3, 500)).toBe(0);
    expect([view().getUint8(500), view().getUint32(504, true)]).toEqual([0, 1]);
    expect(wasi.imports.fd_prestat_dir_name(3, 600, 1)).toBe(0);
    expect(dec.decode(bytes().slice(600, 601))).toBe('/');
    expect(wasi.imports.fd_prestat_get(4, 500)).toBe(8);
    expect(wasi.imports.fd_prestat_dir_name(4, 600, 1)).toBe(8);
  });

  it('fd_fdstat_get describes stdio as character devices', () => {
    const { wasi, view } = setup();
    expect(wasi.imports.fd_fdstat_get(1, 500)).toBe(0);
    expect(view().getUint8(500)).toBe(2);
    expect(view().getBigUint64(508, true)).toBe(0xffffffffffffffffn);
    expect(wasi.imports.fd_fdstat_get(7, 500)).toBe(8);
  });

  it('args and environ expose argv ["./main"] and no variables', () => {
    const { wasi, view, bytes } = setup();
    expect(wasi.imports.args_sizes_get(500, 504)).toBe(0);
    expect(view().getUint32(500, true)).toBe(1);
    expect(view().getUint32(504, true)).toBe(7);
    expect(wasi.imports.args_get(600, 700)).toBe(0);
    expect(view().getUint32(600, true)).toBe(700);
    expect(dec.decode(bytes().slice(700, 707))).toBe('./main\0');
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

const EFAULT = 21;

describe('guest pointers and lengths', () => {
  it('random_get rejects a range outside memory before touching anything', () => {
    const { wasi, bytes } = setup();
    const spy = vi.spyOn(crypto, 'getRandomValues');
    try {
      expect(wasi.imports.random_get(500, 0x7fffffff)).toBe(EFAULT);
      // Guest i32 values arrive signed: 0xffffffff is -1.
      expect(wasi.imports.random_get(500, -1)).toBe(EFAULT);
      expect(wasi.imports.random_get(-16, 8)).toBe(EFAULT);
      expect(wasi.imports.random_get(65_530, 7)).toBe(EFAULT);
      expect(spy).not.toHaveBeenCalled();
      expect(bytes().every((b) => b === 0)).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  it('random_get fills more than one 64 KiB chunk in place and nothing around it', () => {
    const memory = new WebAssembly.Memory({ initial: 2 });
    const wasi = createWasi({ stdin: new Uint8Array(), outputLimitBytes: 10 });
    wasi.bindMemory(memory);
    const bytes = new Uint8Array(memory.buffer);
    expect(wasi.imports.random_get(10, 100_000)).toBe(0);
    expect(bytes.subarray(90_000, 100_010).some((b) => b !== 0)).toBe(true);
    expect(bytes.subarray(0, 10).every((b) => b === 0)).toBe(true);
    expect(bytes.subarray(100_010).every((b) => b === 0)).toBe(true);
    expect(wasi.imports.random_get(0, 131_072)).toBe(0);
    expect(wasi.imports.random_get(1, 131_072)).toBe(EFAULT);
  });

  it('fd_write rejects an out-of-bounds iovec without counting any of it', () => {
    const { wasi, view, writeIovecs } = setup('', 10);
    writeIovecs(['ok']);
    view().setUint32(8, 65_530, true);
    view().setUint32(12, 100, true);
    expect(wasi.imports.fd_write(1, 0, 2, 500)).toBe(EFAULT);
    expect(wasi.stdoutBytes().length).toBe(0);
    // The whole limit is still available.
    const n = writeIovecs(['0123456789']);
    expect(wasi.imports.fd_write(1, 0, n, 500)).toBe(0);
    expect(dec.decode(wasi.stdoutBytes())).toBe('0123456789');
  });

  it('fd_write rejects iovec arrays and result pointers outside memory', () => {
    const { wasi, writeIovecs } = setup();
    const n = writeIovecs(['x']);
    expect(wasi.imports.fd_write(1, -8, n, 500)).toBe(EFAULT);
    expect(wasi.imports.fd_write(1, 0, 0x2000_0000, 500)).toBe(EFAULT);
    expect(wasi.imports.fd_write(1, 0, n, 65_534)).toBe(EFAULT);
    expect(wasi.imports.fd_write(1, 0, n, -4)).toBe(EFAULT);
    expect(wasi.stdoutBytes().length).toBe(0);
  });

  it('fd_read rejects out-of-bounds buffers without consuming stdin', () => {
    const { wasi, view, bytes } = setup('hello');
    view().setUint32(0, 65_534, true);
    view().setUint32(4, 3, true);
    expect(wasi.imports.fd_read(0, 0, 1, 500)).toBe(EFAULT);
    view().setUint32(0, 200, true);
    expect(wasi.imports.fd_read(0, 0, 1, -4)).toBe(EFAULT);
    expect(wasi.imports.fd_read(0, -8, 1, 500)).toBe(EFAULT);
    expect(wasi.imports.fd_read(0, 0, 1, 500)).toBe(0);
    expect(dec.decode(bytes().slice(200, 203))).toBe('hel');
  });

  it('other pointer arguments outside memory return EFAULT', () => {
    const { wasi } = setup();
    expect(wasi.imports.fd_fdstat_get(1, 65_530)).toBe(EFAULT);
    expect(wasi.imports.args_sizes_get(-4, 0)).toBe(EFAULT);
    expect(wasi.imports.args_sizes_get(0, 65_534)).toBe(EFAULT);
    expect(wasi.imports.args_get(65_534, 0)).toBe(EFAULT);
    expect(wasi.imports.args_get(0, 65_534)).toBe(EFAULT);
    expect(wasi.imports.environ_sizes_get(65_534, 0)).toBe(EFAULT);
    expect(wasi.imports.clock_time_get(0, 1n, 65_532)).toBe(EFAULT);
    expect(wasi.imports.fd_prestat_get(3, 65_530)).toBe(EFAULT);
    expect(wasi.imports.fd_prestat_dir_name(3, -1, 1)).toBe(EFAULT);
  });

  it('a path outside memory, too long or under another folder opens nothing', () => {
    const { wasi, bytes } = setup();
    bytes().set(enc.encode('a.txt'), 100);
    const open = (dir: number, path: number, len: number, fdPtr = 500): number =>
      wasi.imports.path_open(dir, 0, path, len, 1, 1n << 6n, 0n, 0, fdPtr);
    expect(open(3, 65_530, 7)).toBe(EFAULT);
    expect(open(3, 100, -1)).toBe(EFAULT);
    expect(open(3, 0, 5_000)).toBe(37);
    expect(open(4, 100, 5)).toBe(8);
    expect(open(3, 100, 5, 65_534)).toBe(EFAULT);
    expect(wasi.imports.fd_fdstat_get(4, 500)).toBe(8);
    expect(open(3, 100, 5)).toBe(0);
    expect(wasi.imports.fd_fdstat_get(4, 500)).toBe(0);
    expect(wasi.imports.fd_seek(4, 0n, 2, 65_534)).toBe(EFAULT);
    expect(wasi.imports.fd_seek(4, 0n, 3, 500)).toBe(28);
    expect(wasi.imports.fd_seek(4, 1n << 62n, 0, 500)).toBe(28);
    expect(wasi.imports.fd_write(4, 65_530, 1, 500)).toBe(EFAULT);
  });

  it.each([[10n], [1.5], [Number.NaN], [Number.POSITIVE_INFINITY], ['3']])(
    'proc_exit turns the non-integer code %s into 1',
    (code) => {
      const { wasi } = setup();
      try {
        wasi.imports.proc_exit(code as unknown as number);
        expect.unreachable();
      } catch (e) {
        expect(e).toBeInstanceOf(ProcExit);
        expect((e as ProcExit).code).toBe(1);
      }
    },
  );

  it('a multibyte flood stops at exactly the limit in raw bytes', () => {
    const { wasi, writeIovecs } = setup('', 65_536);
    const n = writeIovecs(['가'.repeat(100)]);
    let calls = 0;
    expect(() => {
      for (; calls < 1_000; calls++) wasi.imports.fd_write(1, 0, n, 500);
    }).toThrow(OutputLimitExceeded);
    expect(calls).toBe(218);
    expect(wasi.stdoutBytes().length).toBe(65_536);
  });
});
