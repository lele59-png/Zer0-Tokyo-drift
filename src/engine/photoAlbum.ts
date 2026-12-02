import { PhotoAlbumEntry } from '../types/game';

const DB_NAME = 'zer0_tokyo_album_db';
const DB_VERSION = 1;
const STORE_NAME = 'photos';
const FALLBACK_KEY = 'zer0_tokyo_album_fallback_v1';
const MAX_ALBUM_PHOTOS = 60;

function openAlbumDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal buka IndexedDB'));
  });
}

function loadFallbackAlbum(): PhotoAlbumEntry[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PhotoAlbumEntry[];
    return Array.isArray(parsed)
      ? parsed.sort((a, b) => b.createdAt - a.createdAt)
      : [];
  } catch {
    return [];
  }
}

function saveFallbackAlbum(entries: PhotoAlbumEntry[]): void {
  try {
    localStorage.setItem(
      FALLBACK_KEY,
      JSON.stringify(entries.slice(0, 12)),
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function loadPhotoAlbum(): Promise<PhotoAlbumEntry[]> {
  try {
    const db = await openAlbumDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as PhotoAlbumEntry[]) ?? [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return loadFallbackAlbum();
  }
}

export async function savePhotoToAlbum(
  entry: PhotoAlbumEntry,
): Promise<PhotoAlbumEntry[]> {
  try {
    const db = await openAlbumDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(entry);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });

    const all = await loadPhotoAlbum();
    if (all.length > MAX_ALBUM_PHOTOS) {
      const toTrim = all.slice(MAX_ALBUM_PHOTOS);
      for (const old of toTrim) {
        await deletePhotoFromAlbum(old.id);
      }
      return all.slice(0, MAX_ALBUM_PHOTOS);
    }
    return all;
  } catch {
    const prev = loadFallbackAlbum();
    const next = [entry, ...prev.filter((p) => p.id !== entry.id)].slice(
      0,
      MAX_ALBUM_PHOTOS,
    );
    saveFallbackAlbum(next);
    return next;
  }
}

export async function deletePhotoFromAlbum(id: string): Promise<PhotoAlbumEntry[]> {
  try {
    const db = await openAlbumDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
    return await loadPhotoAlbum();
  } catch {
    const next = loadFallbackAlbum().filter((p) => p.id !== id);
    saveFallbackAlbum(next);
    return next;
  }
}

export async function clearPhotoAlbum(): Promise<PhotoAlbumEntry[]> {
  try {
    const db = await openAlbumDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
    return [];
  } catch {
    saveFallbackAlbum([]);
    return [];
  }
}

function triggerPngDownload(dataUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Saves an album photo into the phone's gallery/storage:
 * - On mobile browsers supporting File Web Share (`navigator.canShare({ files })`),
 *   opens the native Share Sheet ("Save Image / Simpan ke Galeri") under album title "zer0 Tokyo".
 * - Otherwise downloads the PNG file directly into Downloads / Pictures.
 */
export async function savePhotoToDeviceGallery(
  entry: PhotoAlbumEntry,
  preferShareSheet = true,
): Promise<'shared' | 'downloaded'> {
  if (
    preferShareSheet &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      const res = await fetch(entry.dataUrl);
      const blob = await res.blob();
      const file = new File([blob], entry.fileName, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'zer0 Tokyo',
          text: `${entry.carName} · ${entry.mapName} (Album zer0 Tokyo)`,
        });
        return 'shared';
      }
    } catch (err) {
      // If user dismissed native share sheet, don't force an extra duplicate download
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
      // Fall back to direct file download on any non-abort error
    }
  }

  triggerPngDownload(entry.dataUrl, entry.fileName);
  return 'downloaded';
}
