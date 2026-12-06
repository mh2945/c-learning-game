const ESUCCESS = 0;
const EBADF = 8;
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

export function createWasi(opts: { stdin: Uint8Array; outputLimitBytes: number }): WasiSession {
  let memory: WebAssembly.Memory | undefined;
  let stdinPos = 0;
  let outputTotal = 0;
  const out: Record<1 | 2, Uint8Array[]> = { 1: [], 2: [] };
  const argv = new TextEncoder().encode('main\0');

  const mem = (): { view: DataView; bytes: Uint8Array } => {
    if (!memory) throw new Error('WASI memory is not bound');
    // Re-read the buffer on every call: memory.grow replaces it.
    return { view: new DataView(memory.buffer), bytes: new Uint8Array(memory.buffer) };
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
      let written = 0;
      let exceeded = false;
      for (let i = 0; i < iovsLen && !exceeded; i++) {
        const ptr = view.getUint32(iovs + i * 8, true);
        const len = view.getUint32(iovs + i * 8 + 4, true);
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
      view.setUint32(nwrittenPtr, written, true);
      return ESUCCESS;
    },
    fd_read(fd, iovs, iovsLen, nreadPtr) {
      if (fd !== 0) return EBADF;
      const { view, bytes } = mem();
      let read = 0;
      for (let i = 0; i < iovsLen; i++) {
        const ptr = view.getUint32(iovs + i * 8, true);
        const len = view.getUint32(iovs + i * 8 + 4, true);
        const chunk = opts.stdin.subarray(stdinPos, stdinPos + len);
        bytes.set(chunk, ptr);
        stdinPos += chunk.length;
        read += chunk.length;
        if (chunk.length < len) break;
      }
      view.setUint32(nreadPtr, read, true);
      return ESUCCESS;
    },
    fd_close: (fd) => (isStdio(fd) ? ESUCCESS : EBADF),
    fd_seek: (fd) => (isStdio(fd) ? ESPIPE : EBADF),
    fd_fdstat_get(fd, ptr) {
      if (!isStdio(fd)) return EBADF;
      const { view } = mem();
      view.setUint8(ptr, 2);
      view.setUint16(ptr + 2, 0, true);
      view.setBigUint64(ptr + 8, 0xffffffffffffffffn, true);
      view.setBigUint64(ptr + 16, 0xffffffffffffffffn, true);
      return ESUCCESS;
    },
    fd_fdstat_set_flags: (fd) => (isStdio(fd) ? ESUCCESS : EBADF),
    fd_prestat_get: () => EBADF,
    fd_prestat_dir_name: () => EBADF,
    path_open: () => ENOTCAPABLE,
    args_sizes_get(argcPtr, argvBufSizePtr) {
      const { view } = mem();
      view.setUint32(argcPtr, 1, true);
      view.setUint32(argvBufSizePtr, argv.length, true);
      return ESUCCESS;
    },
    args_get(argvPtr, argvBufPtr) {
      const { view, bytes } = mem();
      view.setUint32(argvPtr, argvBufPtr, true);
      bytes.set(argv, argvBufPtr);
      return ESUCCESS;
    },
    environ_sizes_get(countPtr, bufSizePtr) {
      const { view } = mem();
      view.setUint32(countPtr, 0, true);
      view.setUint32(bufSizePtr, 0, true);
      return ESUCCESS;
    },
    environ_get: () => ESUCCESS,
    clock_time_get(_id, _precision, timePtr) {
      mem().view.setBigUint64(timePtr, BigInt(Date.now()) * 1_000_000n, true);
      return ESUCCESS;
    },
    random_get(bufPtr, len) {
      const random = new Uint8Array(len);
      for (let at = 0; at < len; at += 65_536) crypto.getRandomValues(random.subarray(at, at + 65_536));
      mem().bytes.set(random, bufPtr);
      return ESUCCESS;
    },
    sched_yield: () => ESUCCESS,
    proc_exit(code) {
      throw new ProcExit(code);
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
