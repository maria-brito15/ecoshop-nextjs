// Replaces lib/media/photo-storage.ts: uploaded photos stay in the IndexedDB of this browser.
const NAME = "ecoshop-demo-photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (files: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction("files", mode).objectStore("files"));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close(); // an open connection would block the deletion when starting over
  }
}

export const listFiles = () => run("readonly", (files) => files.getAllKeys()) as Promise<string[]>;

export async function readFile(name: string) {
  const bytes = (await run("readonly", (files) => files.get(name))) as Uint8Array<ArrayBuffer> | undefined;
  return bytes ? globalThis.Buffer.from(bytes) : null;
}

export async function writeNewFile(name: string, content: Uint8Array): Promise<boolean> {
  try {
    await run("readwrite", (files) => files.add(new Uint8Array(content), name));
    return true;
  } catch (err) {
    if ((err as DOMException).name === "ConstraintError") return false;
    throw err;
  }
}

export async function removeFile(name: string): Promise<boolean> {
  if (!(await listFiles()).includes(name)) return false;
  await run("readwrite", (files) => files.delete(name));
  return true;
}
