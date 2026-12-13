import { describe, expect, it } from 'vitest';
import { DISK_LIMITS, DiskError, ERRNO, createDisk, type Disk, type OpenHow } from './disk.ts';

const enc = new TextEncoder();
const dec = new TextDecoder();

const READ: OpenHow = { read: true };
const WRITE: OpenHow = { write: true, create: true, empty: true };
const APPEND: OpenHow = { write: true, create: true, append: true };
const UPDATE: OpenHow = { read: true, write: true };

function errnoOf(act: () => unknown): number | undefined {
  try {
    act();
  } catch (err) {
    if (err instanceof DiskError) return err.errno;
    throw err;
  }
  return undefined;
}
const readAll = (disk: Disk, fd: number): string => {
  const into = new Uint8Array(DISK_LIMITS.fileBytes);
  return dec.decode(into.subarray(0, disk.read(fd, into)));
};
const save = (disk: Disk, name: string, text: string, how: OpenHow = WRITE): void => {
  const fd = disk.open(name, how);
  disk.write(fd, enc.encode(text));
  disk.close(fd);
};

describe('createDisk', () => {
  it('reads a given file from the start, then says it has ended', () => {
    const disk = createDisk({ 'roster.txt': '가람 3\n' });
    const fd = disk.open('roster.txt', READ);
    expect(readAll(disk, fd)).toBe('가람 3\n');
    expect(disk.read(fd, new Uint8Array(8))).toBe(0);
  });

  it('does not find a file that is not there, whatever its name', () => {
    const disk = createDisk({ 'roster.txt': 'x' });
    for (const name of ['none.txt', 'etc/passwd', '../roster.txt', 'toString', '__proto__', '']) {
      expect(errnoOf(() => disk.open(name, READ)), name).toBe(ERRNO.ENOENT);
    }
    expect(errnoOf(() => disk.open('a/b.txt', WRITE))).toBe(ERRNO.ENOENT);
    for (const folder of ['.', '/', './']) expect(errnoOf(() => disk.open(folder, READ)), folder).toBe(ERRNO.EISDIR);
  });

  it('takes a path that starts in the folder itself', () => {
    const disk = createDisk({ 'roster.txt': 'x' });
    for (const path of ['./roster.txt', '/roster.txt', './/./roster.txt']) {
      expect(readAll(disk, disk.open(path, READ)), path).toBe('x');
    }
    save(disk, './new.txt', 'n');
    expect(disk.left().map((file) => file.name)).toEqual(['new.txt']);
  });

  it('empties a file opened for writing, and adds to the end of one opened for adding', () => {
    const disk = createDisk({ 'a.txt': 'old text' });
    save(disk, 'a.txt', 'new');
    save(disk, 'a.txt', ' more', APPEND);
    expect(disk.left()).toEqual([{ name: 'a.txt', size: 8, text: 'new more' }]);
  });

  it('refuses to write a file opened for reading, and the other way round', () => {
    const disk = createDisk({ 'a.txt': 'x' });
    const reading = disk.open('a.txt', READ);
    expect(errnoOf(() => disk.write(reading, enc.encode('y')))).toBe(ERRNO.EBADF);
    const writing = disk.open('b.txt', WRITE);
    expect(errnoOf(() => disk.read(writing, new Uint8Array(1)))).toBe(ERRNO.EBADF);
  });

  it('refuses a closed or unknown descriptor', () => {
    const disk = createDisk({ 'a.txt': 'x' });
    const fd = disk.open('a.txt', READ);
    disk.close(fd);
    expect(errnoOf(() => disk.read(fd, new Uint8Array(1)))).toBe(ERRNO.EBADF);
    expect(errnoOf(() => disk.close(fd))).toBe(ERRNO.EBADF);
    expect(errnoOf(() => disk.seek(77, 0, 'set'))).toBe(ERRNO.EBADF);
  });

  it('moves the place it reads and writes at', () => {
    const disk = createDisk({ 'a.txt': '0123456789' });
    const fd = disk.open('a.txt', UPDATE);
    expect(disk.seek(fd, 4, 'set')).toBe(4);
    disk.write(fd, enc.encode('XY'));
    expect(disk.seek(fd, 1, 'current')).toBe(7);
    expect(readAll(disk, fd)).toBe('789');
    expect(disk.seek(fd, -2, 'end')).toBe(8);
    expect(errnoOf(() => disk.seek(fd, -1, 'set'))).toBe(ERRNO.EINVAL);
    expect(disk.left()[0]?.text).toBe('0123XY6789');
  });

  it('fills the space before a place past the end with zeros', () => {
    const disk = createDisk({});
    const fd = disk.open('a.bin', WRITE);
    disk.seek(fd, 2, 'set');
    disk.write(fd, Uint8Array.of(7));
    expect(disk.left()).toEqual([{ name: 'a.bin', size: 3, hex: '00 00 07' }]);
  });

  it('writes what fits in a file and then says it is full', () => {
    const disk = createDisk({});
    const fd = disk.open('a.txt', WRITE);
    expect(disk.write(fd, new Uint8Array(DISK_LIMITS.fileBytes - 1))).toBe(DISK_LIMITS.fileBytes - 1);
    expect(disk.write(fd, new Uint8Array(10))).toBe(1);
    expect(errnoOf(() => disk.write(fd, new Uint8Array(10)))).toBe(ERRNO.ENOSPC);
    expect(disk.seek(fd, 2 ** 40, 'set')).toBe(2 ** 40);
    expect(errnoOf(() => disk.write(fd, new Uint8Array(1)))).toBe(ERRNO.ENOSPC);
  });

  it('holds only so many files, and short names', () => {
    const disk = createDisk({ 'given.txt': '' });
    for (let i = 1; i < DISK_LIMITS.maxFiles; i++) save(disk, `f${i}`, '');
    expect(errnoOf(() => disk.open('one-more', WRITE))).toBe(ERRNO.ENOSPC);
    expect(errnoOf(() => disk.open('n'.repeat(256), WRITE))).toBe(ERRNO.ENAMETOOLONG);
    disk.remove('f1');
    save(disk, 'one-more', '');
  });

  it('holds only so many open files', () => {
    const disk = createDisk({ 'a.txt': '' });
    for (let i = 0; i < DISK_LIMITS.maxOpen; i++) disk.open('a.txt', READ);
    expect(errnoOf(() => disk.open('a.txt', READ))).toBe(ERRNO.EMFILE);
  });

  it('renames and removes files', () => {
    const disk = createDisk({ 'a.txt': 'A', 'b.txt': 'B' });
    disk.rename('a.txt', 'b.txt');
    expect(disk.left()).toEqual([{ name: 'b.txt', size: 1, text: 'A' }]);
    expect(errnoOf(() => disk.rename('a.txt', 'c.txt'))).toBe(ERRNO.ENOENT);
    expect(errnoOf(() => disk.rename('b.txt', 'x/c.txt'))).toBe(ERRNO.ENOENT);
    disk.rename('b.txt', 'b.txt');
    disk.remove('b.txt');
    expect(errnoOf(() => disk.remove('b.txt'))).toBe(ERRNO.ENOENT);
    expect(disk.left()).toEqual([]);
  });

  it('refuses to make a file that must be new but is there', () => {
    const disk = createDisk({ 'a.txt': 'A' });
    expect(errnoOf(() => disk.open('a.txt', { ...WRITE, exclusive: true }))).toBe(ERRNO.EEXIST);
  });

  it('tells which files were left new or changed, not the ones only read or written back the same', () => {
    const disk = createDisk({ 'read.txt': 'r', 'same.txt': 's', 'changed.txt': 'c' });
    readAll(disk, disk.open('read.txt', READ));
    save(disk, 'same.txt', 's');
    save(disk, 'changed.txt', 'd');
    save(disk, 'new.txt', '');
    expect(disk.left()).toEqual([
      { name: 'changed.txt', size: 1, text: 'd' },
      { name: 'new.txt', size: 0, text: '' },
    ]);
  });

  it('shows the first bytes of a file that is not text', () => {
    const disk = createDisk({});
    const fd = disk.open('a.bin', WRITE);
    disk.write(fd, Uint8Array.from({ length: 100 }, (_, i) => i));
    disk.write(disk.open('b.bin', WRITE), Uint8Array.of(0xff, 0xfe));
    const [a, b] = disk.left();
    expect(a).toMatchObject({ name: 'a.bin', size: 100 });
    expect(a?.text).toBeUndefined();
    expect(a?.hex?.split(' ')).toHaveLength(DISK_LIMITS.hexBytes);
    expect(a?.hex).toMatch(/^00 01 02 .* 3e 3f$/);
    expect(b?.hex).toBe('ff fe');
  });

  it('names the files still open, each once', () => {
    const disk = createDisk({ 'a.txt': '' });
    disk.open('a.txt', READ);
    disk.open('a.txt', READ);
    const b = disk.open('b.txt', WRITE);
    expect(disk.stillOpen()).toEqual(['a.txt', 'b.txt']);
    disk.close(b);
    expect(disk.stillOpen()).toEqual(['a.txt']);
  });
});
