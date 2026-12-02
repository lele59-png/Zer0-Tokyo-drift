import { PhotoAlbumEntry } from '../types/game';

const DB_NAME = 'zer0_tokyo_album_db';
const DB_VERSION = 1;
const STORE_NAME = 'photos';
const FALLBACK_KEY = 'zer0_tokyo_album_fallback_v1';
const PERMISSION_KEY = 'zer0_tokyo_storage_perm_v1';
const MAX_ALBUM_PHOTOS = 60;

export type StoragePermissionState = 'prompt' | 'granted' | 'denied';

export interface GallerySaveResult {
  status: 'gallery' | 'shared' | 'downloaded' | 'denied' | 'cancelled' | 'error';
  message: string;
}

interface AndroidGalleryBridge {
  hasStoragePermission?: () => boolean;
  requestStoragePermission?: () => void;
  saveImageToGallery?: (
    base64DataUrl: string,
    fileName: string,
    albumName: string,
  ) => string;
}

declare global {
  interface Window {
    ZeroTokyoGallery?: AndroidGalleryBridge;
    showSaveFilePicker?: (options?: {
      suggestedName?: string;
      types?: Array<{
        description?: string;
        accept: Record<string, string[]>;
      }>;
    }) => Promise<{
      createWritable: () => Promise<{
        write: (data: Blob) => Promise<void>;
        close: () => Promise<void>;
      }>;
    }>;
  }
}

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
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(entries.slice(0, 12)));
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

export function getStoragePermissionState(): StoragePermissionState {
  if (typeof window !== 'undefined' && window.ZeroTokyoGallery?.hasStoragePermission) {
    try {
      if (window.ZeroTokyoGallery.hasStoragePermission()) {
        return 'granted';
      }
    } catch {
      // ignore bridge check error
    }
  }
  try {
    const saved = localStorage.getItem(PERMISSION_KEY);
    if (saved === 'granted' || saved === 'denied') {
      return saved;
    }
  } catch {
    // ignore storage read error
  }
  return 'prompt';
}

function setSavedStoragePermission(state: StoragePermissionState): void {
  try {
    localStorage.setItem(PERMISSION_KEY, state);
  } catch {
    // ignore storage write error
  }
}

export async function requestStoragePermission(): Promise<StoragePermissionState> {
  if (typeof window !== 'undefined' && window.ZeroTokyoGallery?.requestStoragePermission) {
    if (window.ZeroTokyoGallery.hasStoragePermission?.()) {
      setSavedStoragePermission('granted');
      return 'granted';
    }

    const granted = await new Promise<boolean>((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('zer0-storage-permission', onResult as EventListener);
        resolve(Boolean(window.ZeroTokyoGallery?.hasStoragePermission?.()));
      }, 15000);

      const onResult = (ev: CustomEvent<{ granted?: boolean }>) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        window.removeEventListener('zer0-storage-permission', onResult as EventListener);
        resolve(Boolean(ev.detail?.granted));
      };

      window.addEventListener('zer0-storage-permission', onResult as EventListener);
      try {
        window.ZeroTokyoGallery?.requestStoragePermission?.();
      } catch {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          window.removeEventListener('zer0-storage-permission', onResult as EventListener);
          resolve(false);
        }
      }
    });

    const nextState: StoragePermissionState = granted ? 'granted' : 'denied';
    setSavedStoragePermission(nextState);
    return nextState;
  }

  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      await navigator.storage.persist().catch(() => false);
    }
  } catch {
    // ignore browser persist error
  }

  setSavedStoragePermission('granted');
  return 'granted';
}

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    return new Blob([], { type: 'image/png' });
  }
  const header = dataUrl.slice(0, commaIdx);
  const mimeMatch = /data:([^;]+)/.exec(header);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const base64 = dataUrl.slice(commaIdx + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 30000);
}

/**
 * Saves an album photo into phone gallery / device storage:
 * 1. Android APK native bridge (`ZeroTokyoGallery`) saves directly into MediaStore `Pictures/zer0 Tokyo`.
 * 2. Mobile browser Web Share Sheet (`navigator.share({ files })`) for native "Save Image to Gallery".
 * 3. File System Access API (`showSaveFilePicker`) if supported when explicitly saving.
 * 4. Reliable `Blob` Object URL download fallback (`zer0-Tokyo-*.png`).
 */
export async function savePhotoToDeviceGallery(
  entry: PhotoAlbumEntry,
  preferShareSheet = true,
): Promise<GallerySaveResult> {
  // 1. Native Android APK MediaStore bridge (writes directly to Gallery -> Pictures/zer0 Tokyo)
  if (typeof window !== 'undefined' && window.ZeroTokyoGallery?.saveImageToGallery) {
    if (!window.ZeroTokyoGallery.hasStoragePermission?.()) {
      const perm = await requestStoragePermission();
      if (perm !== 'granted') {
        return {
          status: 'denied',
          message: 'Kebenaran storan ditolak. Sila benarkan akses foto/storan untuk simpan ke galeri.',
        };
      }
    }
    try {
      const res = window.ZeroTokyoGallery.saveImageToGallery(
        entry.dataUrl,
        entry.fileName,
        'zer0 Tokyo',
      );
      if (res === 'OK') {
        return {
          status: 'gallery',
          message: 'Disimpan ke Galeri Telefon (Album Pictures/zer0 Tokyo)!',
        };
      }
      if (res === 'PERMISSION_DENIED') {
        const perm = await requestStoragePermission();
        if (perm === 'granted') {
          const retry = window.ZeroTokyoGallery.saveImageToGallery(
            entry.dataUrl,
            entry.fileName,
            'zer0 Tokyo',
          );
          if (retry === 'OK') {
            return {
              status: 'gallery',
              message: 'Disimpan ke Galeri Telefon (Album Pictures/zer0 Tokyo)!',
            };
          }
        }
        return {
          status: 'denied',
          message: 'Kebenaran storan diperlukan dalam Tetapan peranti.',
        };
      }
      return {
        status: 'error',
        message: `Gagal simpan ke galeri (${res}).`,
      };
    } catch {
      return {
        status: 'error',
        message: 'Gagal mengakses storan galeri Android.',
      };
    }
  }

  const blob = dataUrlToBlob(entry.dataUrl);

  // 2. Mobile Web Share API (must run cleanly with minimal async gap)
  if (
    preferShareSheet &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      const file = new File([blob], entry.fileName, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'zer0 Tokyo',
          text: `${entry.carName} · ${entry.mapName} (Album zer0 Tokyo)`,
        });
        return {
          status: 'shared',
          message: 'Pilih "Simpan Imej / Save Image" untuk masuk ke Galeri telefon.',
        };
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          status: 'cancelled',
          message: 'Perkongsian ke galeri dibatalkan.',
        };
      }
      // Fall through to File Picker / Blob download
    }
  }

  // 3. Direct storage folder save picker when user explicitly clicks Save
  if (
    preferShareSheet &&
    typeof window !== 'undefined' &&
    typeof window.showSaveFilePicker === 'function'
  ) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: entry.fileName,
        types: [
          {
            description: 'Imej PNG zer0 Tokyo',
            accept: { 'image/png': ['.png'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return {
        status: 'gallery',
        message: 'Gambar berjaya disimpan terus ke folder storan pilihan anda!',
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          status: 'cancelled',
          message: 'Simpanan fail dibatalkan.',
        };
      }
    }
  }

  // 4. Reliable Blob Object URL download fallback
  try {
    triggerBlobDownload(blob, entry.fileName);
    return {
      status: 'downloaded',
      message: 'Fail PNG dimuat turun ke storan Muat Turun (Downloads).',
    };
  } catch {
    return {
      status: 'error',
      message: 'Pelayar menyekat muat turun. Buka dari pelayar Chrome/APK untuk simpan.',
    };
  }
}
