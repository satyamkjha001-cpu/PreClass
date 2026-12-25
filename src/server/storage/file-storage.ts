import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/server/config/env";

/**
 * Private file storage.
 *
 * Files are kept in a folder on this computer. To use Cloudflare R2 later,
 * write another FileStorage and change the last line of this file.
 */
export interface FileStorage {
  /** Stores the bytes and returns the key needed to read them again. */
  save(bytes: Uint8Array, extension: "pdf"): Promise<string>;
  read(key: string): Promise<Uint8Array<ArrayBuffer>>;
  /** Succeeds when the file is already gone. */
  delete(key: string): Promise<void>;
}

// Keys are always generated here, never taken from a file name. Checking the
// shape again stops a bad key from reaching files outside the folder.
const KEY_PATTERN = /^[0-9a-f-]{36}\.pdf$/;

function resolvePath(key: string): string {
  if (!KEY_PATTERN.test(key)) {
    throw new Error("Invalid storage key");
  }

  return path.join(
    path.resolve(/* turbopackIgnore: true */ getEnv().STORAGE_DIR),
    key,
  );
}

const localStorage: FileStorage = {
  async save(bytes, extension) {
    const key = `${randomUUID()}.${extension}`;
    const filePath = resolvePath(key);

    await mkdir(path.dirname(filePath), { recursive: true });
    // "wx" refuses to overwrite; 0o600 lets only the server's user read it.
    await writeFile(filePath, bytes, { flag: "wx", mode: 0o600 });

    return key;
  },

  async read(key) {
    return new Uint8Array(await readFile(resolvePath(key)));
  },

  async delete(key) {
    await rm(resolvePath(key), { force: true });
  },
};

export const fileStorage: FileStorage = localStorage;
