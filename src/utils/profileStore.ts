import type { UserProfile } from '../types';

const IDB_NAME = 'maxfitness_profiles_idb_v1';
const IDB_VERSION = 1;
const IDB_STORE = 'profiles';
const LOCAL_PROFILES_KEY = 'maxfitness_local_profiles_v1';

function openProfileDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'uid' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

export function loadLocalProfileCacheSync(): Record<string, UserProfile> {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, UserProfile>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export async function saveProfileToStore(profile: UserProfile): Promise<void> {
  if (!profile?.uid) return;
  // 1. Best-effort localStorage mirror for fast sync reads
  try {
    const cache = loadLocalProfileCacheSync();
    cache[profile.uid] = profile;
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(cache));
  } catch {
    // localStorage 5 MB quota may be full because of gym/member photos; IndexedDB below handles large avatars reliably.
  }

  // 2. Durable IndexedDB store (hundreds of MB quota, survives sign-out & browser restarts)
  let db: IDBDatabase | null = null;
  try {
    db = await openProfileDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(profile);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    });
  } catch {
    // ignore if browser blocks IndexedDB (e.g. restricted private mode)
  } finally {
    db?.close();
  }
}

export async function loadProfileFromStore(uid: string): Promise<UserProfile | undefined> {
  if (!uid) return undefined;
  let db: IDBDatabase | null = null;
  try {
    db = await openProfileDb();
    const record = await new Promise<UserProfile | undefined>((resolve, reject) => {
      const tx = db!.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(uid);
      req.onsuccess = () => resolve(req.result as UserProfile | undefined);
      req.onerror = () => reject(req.error || new Error('IndexedDB read failed'));
    });
    if (record?.uid === uid) return record;
  } catch {
    // fallback to localStorage mirror below
  } finally {
    db?.close();
  }
  return loadLocalProfileCacheSync()[uid];
}

export async function removeProfileFromStore(uid: string): Promise<void> {
  if (!uid) return;
  try {
    const cache = loadLocalProfileCacheSync();
    if (uid in cache) {
      delete cache[uid];
      localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(cache));
    }
  } catch {
    // ignore
  }
  let db: IDBDatabase | null = null;
  try {
    db = await openProfileDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(uid);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB delete failed'));
    });
  } catch {
    // ignore
  } finally {
    db?.close();
  }
}
