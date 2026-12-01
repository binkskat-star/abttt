import type { KeyMeta } from "@/lib/range/data";

const DB_NAME = "range-vault";
const STORE = "sealed";

type Sealed = KeyMeta & {
  iv: string;
  ciphertext: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Key vault failed to open"));
  });
}

function idbGet<T>(key: string): Promise<T | undefined> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readonly");
        const req = tx.objectStore(STORE).get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => reject(req.error ?? new Error("Key vault read failed"));
      }),
  );
}

function idbSet(key: string, value: unknown): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("Key vault write failed"));
      }),
  );
}

function idbDel(key: string): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("Key vault delete failed"));
      }),
  );
}

function idbKeys(): Promise<string[]> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readonly");
        const req = tx.objectStore(STORE).getAllKeys();
        req.onsuccess = () => resolve((req.result as IDBValidKey[]).map(String));
        req.onerror = () => reject(req.error ?? new Error("Key vault list failed"));
      }),
  );
}

async function wrappingKey(): Promise<CryptoKey> {
  const existing = await idbGet<CryptoKey>("wrapping-key");
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  await idbSet("wrapping-key", key);
  return key;
}

function toB64(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function publicIdFrom(bytes: Uint8Array) {
  return [...bytes]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

export function toMeta(sealed: Sealed): KeyMeta {
  return {
    deviceId: sealed.deviceId,
    publicId: sealed.publicId,
    createdAt: sealed.createdAt,
    present: sealed.present,
  };
}

export async function listKeys(): Promise<KeyMeta[]> {
  const keys = await idbKeys();
  const metas: KeyMeta[] = [];
  for (const key of keys) {
    if (!key.startsWith("device:")) continue;
    const sealed = await idbGet<Sealed>(key);
    if (sealed) metas.push(toMeta(sealed));
  }
  metas.sort((a, b) => b.createdAt - a.createdAt);
  return metas;
}

/** 256 random bits, sealed with a non-extractable AES-GCM wrapping key. */
export async function sealKey(deviceId: string): Promise<KeyMeta> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  try {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", raw));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const wrap = await wrappingKey();
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, wrap, raw));
    const sealed: Sealed = {
      deviceId,
      publicId: publicIdFrom(digest.slice(0, 8)),
      createdAt: Date.now(),
      present: { bluetooth: true, uwb: true, nfc: true },
      iv: toB64(iv),
      ciphertext: toB64(cipher),
    };
    await idbSet(`device:${deviceId}`, sealed);
    return toMeta(sealed);
  } finally {
    raw.fill(0);
  }
}

export async function dropKey(deviceId: string) {
  await idbDel(`device:${deviceId}`);
}

export async function setPresent(
  deviceId: string,
  radio: keyof KeyMeta["present"],
  on: boolean,
): Promise<KeyMeta | null> {
  const sealed = await idbGet<Sealed>(`device:${deviceId}`);
  if (!sealed) return null;
  sealed.present = { ...sealed.present, [radio]: on };
  await idbSet(`device:${deviceId}`, sealed);
  return toMeta(sealed);
}
