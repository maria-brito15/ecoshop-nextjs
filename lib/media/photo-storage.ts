// lib/media/photo-storage.ts
// Where photo files live (ADR-0011: local file system). No business rule here: the photo
// service decides names, types and sizes.

import fs from "fs/promises";
import path from "path";

export const PHOTOS_DIR = path.join(process.cwd(), "public/data_photos");

const hasCode = (err: unknown, code: string) => (err as NodeJS.ErrnoException).code === code;

export async function listFiles(directory = PHOTOS_DIR): Promise<string[]> {
  return fs.readdir(directory).catch(() => []);
}

/** @returns null when the file cannot be read. */
export async function readFile(name: string, directory = PHOTOS_DIR): Promise<Buffer | null> {
  return fs.readFile(path.join(directory, name)).catch(() => null);
}

/** Atomic: of two writes with the same name only one wins. @returns false if the name is taken. */
export async function writeNewFile(name: string, content: Buffer, directory = PHOTOS_DIR): Promise<boolean> {
  await fs.mkdir(directory, { recursive: true });
  try {
    await fs.writeFile(path.join(directory, name), content, { flag: "wx" });
    return true;
  } catch (err) {
    if (hasCode(err, "EEXIST")) return false;
    throw err;
  }
}

/** @returns false if there is no such file. */
export async function removeFile(name: string, directory = PHOTOS_DIR): Promise<boolean> {
  try {
    await fs.unlink(path.join(directory, name));
    return true;
  } catch (err) {
    if (hasCode(err, "ENOENT")) return false;
    throw err;
  }
}
