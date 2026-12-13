// The files of one run: a single folder kept in memory, made for the run and gone after it. Nothing here can reach a
// real file. Names and contents come from the program, so every size is bounded.

import type { LeftFile } from '@clg/core';

export const DISK_LIMITS = {
  maxFiles: 16,
  maxOpen: 32,
  fileBytes: 65_536,
  nameBytes: 255,
  /** Of a file that is not text, this many bytes are shown. */
  hexBytes: 64,
} as const;

/** WASI error numbers. */
export const ERRNO = {
  EBADF: 8,
  EEXIST: 20,
  EINVAL: 28,
  EISDIR: 31,
  EMFILE: 33,
  ENAMETOOLONG: 37,
  ENOENT: 44,
  ENOSPC: 51,
} as const;

export class DiskError extends Error {
  readonly errno: number;
  constructor(errno: number) {
    super(`disk error ${errno}`);
    this.name = 'DiskError';
    this.errno = errno;
  }
}

export interface OpenHow {
  read?: boolean;
  write?: boolean;
  /** Every write goes to the end. */
  append?: boolean;
  create?: boolean;
  /** With `create`: fail when the file is there. */
  exclusive?: boolean;
  /** Start with nothing in it. */
  empty?: boolean;
}

export type SeekFrom = 'set' | 'current' | 'end';

export interface Disk {
  open(path: string, how: OpenHow): number;
  close(fd: number): void;
  /** Reads into `into` and returns how many bytes; 0 at the end of the file. */
  read(fd: number, into: Uint8Array): number;
  /** Writes what fits and returns how many bytes that was. */
  write(fd: number, from: Uint8Array): number;
  seek(fd: number, offset: number, from: SeekFrom): number;
  remove(path: string): void;
  rename(from: string, to: string): void;
  isOpen(fd: number): boolean;
  /** The files that are new or not as they were given, in the order they were made. */
  left(): LeftFile[];
  /** The names of the files still open. */
  stillOpen(): string[];
}

interface Contents {
  bytes: Uint8Array;
  size: number;
}

interface Handle {
  readonly name: string;
  readonly file: Contents;
  readonly how: OpenHow;
  at: number;
}

// 0 to 2 are the program's input and outputs, 3 is the folder.
const FIRST_FD = 4;
const NO_BYTES = new Uint8Array(0);

/** A byte no text holds: a control character other than tab, line feed and carriage return. */
const isControl = (byte: number): boolean =>
  (byte < 0x20 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0d) || byte === 0x7f;

function textOf(bytes: Uint8Array): string | undefined {
  if (bytes.some(isControl)) return undefined;
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return undefined; // not UTF-8
  }
}

function hexOf(bytes: Uint8Array): string {
  return Array.from(bytes.subarray(0, DISK_LIMITS.hexBytes), (b) => b.toString(16).padStart(2, '0')).join(' ');
}

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((byte, i) => byte === b[i]);

export function createDisk(given: Readonly<Record<string, string>>): Disk {
  const encoder = new TextEncoder();
  const before = new Map(Object.entries(given).map(([name, text]) => [name, encoder.encode(text)]));
  const files = new Map<string, Contents>([...before].map(([name, bytes]) => [name, { bytes: bytes.slice(), size: bytes.length }]));
  const handles = new Map<number, Handle>();

  const handle = (fd: number): Handle => {
    const h = handles.get(fd);
    if (h === undefined) throw new DiskError(ERRNO.EBADF);
    return h;
  };
  /** The file's name in a path: `a.txt`, `./a.txt` and `/a.txt` are the same file. */
  const nameIn = (path: string): string => {
    const name = path.replace(/^(?:\.?\/+)+/, '');
    if (name === '.' || (name === '' && path !== '')) throw new DiskError(ERRNO.EISDIR);
    // There are no folders, so a path that goes through one leads nowhere.
    if (name === '' || name === '..' || name.includes('/')) throw new DiskError(ERRNO.ENOENT);
    if (encoder.encode(name).length > DISK_LIMITS.nameBytes) throw new DiskError(ERRNO.ENAMETOOLONG);
    return name;
  };
  const contents = (file: Contents): Uint8Array => file.bytes.subarray(0, file.size);

  return {
    open(path, how) {
      const name = nameIn(path);
      if (handles.size >= DISK_LIMITS.maxOpen) throw new DiskError(ERRNO.EMFILE);
      let file = files.get(name);
      if (file !== undefined && how.create === true && how.exclusive === true) throw new DiskError(ERRNO.EEXIST);
      if (file === undefined) {
        if (how.create !== true) throw new DiskError(ERRNO.ENOENT);
        if (files.size >= DISK_LIMITS.maxFiles) throw new DiskError(ERRNO.ENOSPC);
        file = { bytes: NO_BYTES, size: 0 };
        files.set(name, file);
      } else if (how.empty === true) {
        // New bytes, not only a new size: what was there must not show again past the end.
        file.bytes = NO_BYTES;
        file.size = 0;
      }
      let fd = FIRST_FD;
      while (handles.has(fd)) fd++;
      handles.set(fd, { name, file, how, at: 0 });
      return fd;
    },
    close(fd) {
      handle(fd);
      handles.delete(fd);
    },
    read(fd, into) {
      const h = handle(fd);
      if (h.how.read !== true) throw new DiskError(ERRNO.EBADF);
      const chunk = contents(h.file).subarray(h.at, h.at + into.length);
      into.set(chunk);
      h.at += chunk.length;
      return chunk.length;
    },
    write(fd, from) {
      const h = handle(fd);
      if (h.how.write !== true) throw new DiskError(ERRNO.EBADF);
      const { file } = h;
      if (h.how.append === true) h.at = file.size;
      if (from.length === 0) return 0;
      const taken = from.subarray(0, Math.max(0, DISK_LIMITS.fileBytes - h.at));
      if (taken.length === 0) throw new DiskError(ERRNO.ENOSPC);
      const end = h.at + taken.length;
      if (end > file.bytes.length) {
        const grown = new Uint8Array(Math.min(DISK_LIMITS.fileBytes, Math.max(end, file.bytes.length * 2, 256)));
        grown.set(contents(file));
        file.bytes = grown;
      }
      file.bytes.set(taken, h.at);
      file.size = Math.max(file.size, end);
      h.at = end;
      return taken.length;
    },
    seek(fd, offset, from) {
      const h = handle(fd);
      const at = offset + { set: 0, current: h.at, end: h.file.size }[from];
      if (!Number.isSafeInteger(at) || at < 0) throw new DiskError(ERRNO.EINVAL);
      h.at = at;
      return at;
    },
    remove(path) {
      if (!files.delete(nameIn(path))) throw new DiskError(ERRNO.ENOENT);
    },
    rename(from, to) {
      const [oldName, newName] = [nameIn(from), nameIn(to)];
      const file = files.get(oldName);
      if (file === undefined) throw new DiskError(ERRNO.ENOENT);
      files.delete(oldName);
      files.set(newName, file);
    },
    isOpen: (fd) => handles.has(fd),
    left() {
      const left: LeftFile[] = [];
      for (const [name, file] of files) {
        const bytes = contents(file);
        const was = before.get(name);
        if (was !== undefined && sameBytes(was, bytes)) continue;
        const text = textOf(bytes);
        left.push({ name, size: file.size, ...(text === undefined ? { hex: hexOf(bytes) } : { text }) });
      }
      return left;
    },
    stillOpen: () => [...new Set([...handles.values()].map((h) => h.name))],
  };
}
