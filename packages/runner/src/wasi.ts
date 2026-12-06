const ESUCCESS = 0;
const EBADF = 8;
const EFAULT = 21;
const ENOTCAPABLE = 76;
const ESPIPE = 70;

export class ProcExit extends Error {
  readonly code: number;
  constructor(code: number) {
    super(`proc_exit(${code})`);
    this.name = 'ProcExit';
    this.code = code;
  }
}

export class OutputLimitExceeded extends Error {
  constructor() {
    super('output limit exceeded');
    this.name = 'OutputLimitExceeded';
  }
}

export interface WasiImports {
  fd_write(fd: number, iovs: number, iovsLen: number, nwrittenPtr: number): number;
  fd_read(fd: number, iovs: number, iovsLen: number, nreadPtr: number): number;
  fd_close(fd: number): number;
  fd_seek(fd: number, offsetLo: number, offsetHi: number, whence: number, newOffsetPtr: number): number;
  fd_fdstat_get(fd: number, ptr: number): number;
  fd_fdstat_set_flags(fd: number, flags: number): number;
  fd_prestat_get(fd: number, ptr: number): number;
  fd_prestat_dir_name(fd: number, pathPtr: number, pathLen: number): number;
  path_open(...args: number[]): number;
  args_sizes_get(argcPtr: number, argvBufSizePtr: number): number;
  args_get(argvPtr: number, argvBufPtr: number): number;
  environ_sizes_get(countPtr: number, bufSizePtr: number): number;
  environ_get(environPtr: number, environBufPtr: number): number;
  clock_time_get(id: number, precision: bigint, timePtr: number): number;
  random_get(bufPtr: number, len: number): number;
  sched_yield(): number;
  proc_exit(code: number): never;
}

export interface WasiSession {
  readonly imports: WasiImports;
  bindMemory(memory: WebAssembly.Memory): void;
  stdoutBytes(): Uint8Array;
  stderrBytes(): Uint8Array;
}

const isStdio = (fd: number): boolean => fd >= 0 && fd <= 2;

const RANDOM_CHUNK_BYTES = 65_536; // crypto.getRandomValues fills at most 64 KiB per call

// A non-integer exit code (a guest can import proc_exit with an i64 or f64 parameter) becomes 1.
const exitCodeOf = (code: unknown): number => (typeof code === 'number' && Number.isInteger(code) ? code : 1);

export function createWasi(opts: { stdin: Uint8Array; outputLimitBytes: number }): WasiSession {
  let memory: WebAssembly.Memory | undefined;
  let stdinPos = 0;
  let outputTotal = 0;
  const out: Record<1 | 2, Uint8Array[]> = { 1: [], 2: [] };
  const argv = new TextEncoder().encode('main\0');

  const mem = (): { view: DataView; bytes: Uint8Array<ArrayBuffer> } => {
    if (!memory) throw new Error('WASI memory is not bound');
    // Re-read the buffer on every call: memory.grow replaces it.
    return { view: new DataView(memory.buffer), bytes: new Uint8Array(memory.buffer) };
  };

  // Guest pointers and lengths arrive as signed i32, so read them as unsigned before comparing.
  // Every range is checked before anything is read, written, or counted; a bad one gives EFAULT.
  const fits = (bytes: Uint8Array, ptr: number, len: number): boolean => (ptr >>> 0) + (len >>> 0) <= bytes.length;

  // Checks an iovec array ({ u32 ptr, u32 len } pairs) and every buffer it names. Returns the
  // array's offset, or null if any of it is outside memory. Allocates nothing per entry.
  const checkIovecs = (view: DataView, bytes: Uint8Array, iovs: number, iovsLen: number): number | null => {
    const at = iovs >>> 0;
    const count = iovsLen >>> 0;
    if (at + count * 8 > bytes.length) return null; // count * 8 can pass 2^32, so not via fits()
    for (let i = 0; i < count; i++) {
      if (!fits(bytes, view.getUint32(at + i * 8, true), view.getUint32(at + i * 8 + 4, true))) return null;
    }
    return at;
  };

  const concat = (chunks: Uint8Array[]): Uint8Array => {
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const result = new Uint8Array(total);
    let at = 0;
    for (const c of chunks) {
      result.set(c, at);
      at += c.length;
    }
    return result;
  };

  const imports: WasiImports = {
    fd_write(fd, iovs, iovsLen, nwrittenPtr) {
      if (fd !== 1 && fd !== 2) return EBADF;
      const { view, bytes } = mem();
      const at = checkIovecs(view, bytes, iovs, iovsLen);
      if (at === null || !fits(bytes, nwrittenPtr, 4)) return EFAULT;
      let written = 0;
      let exceeded = false;
      for (let i = 0; i < iovsLen >>> 0 && !exceeded; i++) {
        const ptr = view.getUint32(at + i * 8, true);
        const len = view.getUint32(at + i * 8 + 4, true);
        const room = opts.outputLimitBytes - outputTotal;
        const take = Math.min(len, room);
        if (take > 0) {
          out[fd].push(bytes.slice(ptr, ptr + take));
          outputTotal += take;
          written += take;
        }
        if (take < len) exceeded = true;
      }
      if (exceeded) throw new OutputLimitExceeded();
      view.setUint32(nwrittenPtr >>> 0, written, true);
      return ESUCCESS;
    },
    fd_read(fd, iovs, iovsLen, nreadPtr) {
      if (fd !== 0) return EBADF;
      const { view, bytes } = mem();
      const at = checkIovecs(view, bytes, iovs, iovsLen);
      if (at === null || !fits(bytes, nreadPtr, 4)) return EFAULT;
      let read = 0;
      for (let i = 0; i < iovsLen >>> 0; i++) {
        const ptr = view.getUint32(at + i * 8, true);
        const len = view.getUint32(at + i * 8 + 4, true);
        const chunk = opts.stdin.subarray(stdinPos, stdinPos + len);
        bytes.set(chunk, ptr);
        stdinPos += chunk.length;
        read += chunk.length;
        if (chunk.length < len) break;
      }
      view.setUint32(nreadPtr >>> 0, read, true);
      return ESUCCESS;
    },
    fd_close: (fd) => (isStdio(fd) ? ESUCCESS : EBADF),
    fd_seek: (fd) => (isStdio(fd) ? ESPIPE : EBADF),
    fd_fdstat_get(fd, ptr) {
      if (!isStdio(fd)) return EBADF;
      const { view, bytes } = mem();
      if (!fits(bytes, ptr, 24)) return EFAULT;
      const at = ptr >>> 0;
      view.setUint8(at, 2);
      view.setUint16(at + 2, 0, true);
      view.setBigUint64(at + 8, 0xffffffffffffffffn, true);
      view.setBigUint64(at + 16, 0xffffffffffffffffn, true);
      return ESUCCESS;
    },
    fd_fdstat_set_flags: (fd) => (isStdio(fd) ? ESUCCESS : EBADF),
    fd_prestat_get: () => EBADF,
    fd_prestat_dir_name: () => EBADF,
    path_open: () => ENOTCAPABLE,
    args_sizes_get(argcPtr, argvBufSizePtr) {
      const { view, bytes } = mem();
      if (!fits(bytes, argcPtr, 4) || !fits(bytes, argvBufSizePtr, 4)) return EFAULT;
      view.setUint32(argcPtr >>> 0, 1, true);
      view.setUint32(argvBufSizePtr >>> 0, argv.length, true);
      return ESUCCESS;
    },
    args_get(argvPtr, argvBufPtr) {
      const { view, bytes } = mem();
      if (!fits(bytes, argvPtr, 4) || !fits(bytes, argvBufPtr, argv.length)) return EFAULT;
      view.setUint32(argvPtr >>> 0, argvBufPtr >>> 0, true);
      bytes.set(argv, argvBufPtr >>> 0);
      return ESUCCESS;
    },
    environ_sizes_get(countPtr, bufSizePtr) {
      const { view, bytes } = mem();
      if (!fits(bytes, countPtr, 4) || !fits(bytes, bufSizePtr, 4)) return EFAULT;
      view.setUint32(countPtr >>> 0, 0, true);
      view.setUint32(bufSizePtr >>> 0, 0, true);
      return ESUCCESS;
    },
    environ_get: () => ESUCCESS,
    clock_time_get(_id, _precision, timePtr) {
      const { view, bytes } = mem();
      if (!fits(bytes, timePtr, 8)) return EFAULT;
      view.setBigUint64(timePtr >>> 0, BigInt(Date.now()) * 1_000_000n, true);
      return ESUCCESS;
    },
    random_get(bufPtr, len) {
      // Check first, then fill guest memory in place: no host buffer sized by the guest's len.
      const { bytes } = mem();
      if (!fits(bytes, bufPtr, len)) return EFAULT;
      const start = bufPtr >>> 0;
      const end = start + (len >>> 0);
      for (let at = start; at < end; at += RANDOM_CHUNK_BYTES) {
        crypto.getRandomValues(bytes.subarray(at, Math.min(at + RANDOM_CHUNK_BYTES, end)));
      }
      return ESUCCESS;
    },
    sched_yield: () => ESUCCESS,
    proc_exit(code) {
      throw new ProcExit(exitCodeOf(code));
    },
  };

  return {
    imports,
    bindMemory(m) {
      memory = m;
    },
    stdoutBytes: () => concat(out[1]),
    stderrBytes: () => concat(out[2]),
  };
}
