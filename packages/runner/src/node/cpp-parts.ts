// The parts of a C++ program that are compiled ahead (compile.ts), kept in packages/runner/dist/cpp.
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CPP_PARTS, compileCppPart, cppPartsRecipe, type CppPart } from '../compile.ts';

const FOLDER = new URL('../../dist/cpp/', import.meta.url);
const KEY_FILE = new URL('key.txt', FOLDER);
export const cppPartsFolder = fileURLToPath(FOLDER);

/** Changes whenever the parts would come out differently. */
const key = (): string => createHash('sha256').update(cppPartsRecipe()).digest('hex');

const read = async (url: URL): Promise<Buffer | null> => readFile(url).catch(() => null);

const isCurrent = async (): Promise<boolean> => (await read(KEY_FILE))?.toString('utf8') === key();

let current: Promise<boolean> | undefined;

/** A part made by `buildCppParts`; null when there is none, or only one of another recipe. */
export async function readCppPart(part: CppPart): Promise<Uint8Array | null> {
  current ??= isCurrent();
  const file = (await current) ? await read(new URL(part, FOLDER)) : null;
  return file === null ? null : new Uint8Array(file);
}

/** Makes every part, unless they are there already. Returns whether it had to. */
export async function buildCppParts(): Promise<boolean> {
  if (await isCurrent()) return false;
  await mkdir(FOLDER, { recursive: true });
  for (const part of CPP_PARTS) {
    // Written beside and then renamed, so that nobody reads half a file.
    const beside = new URL(`${part}.new`, FOLDER);
    await writeFile(beside, await compileCppPart(part));
    await rename(beside, new URL(part, FOLDER));
  }
  await writeFile(KEY_FILE, key());
  return true;
}
