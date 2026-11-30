import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

import { DEFAULT_SETTINGS } from '@/constants/config';
import type { SavedPhoto, Settings, Stats } from '@/types';

const KEYS = {
  settings: '@autovision/settings',
  stats: '@autovision/stats',
  gallery: '@autovision/gallery',
} as const;

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

export const loadSettings = () => readJson<Settings>(KEYS.settings, DEFAULT_SETTINGS);
export const saveSettings = (s: Settings) => AsyncStorage.setItem(KEYS.settings, JSON.stringify(s));

export const loadStats = () => readJson<Stats>(KEYS.stats, { accepted: 0, rejected: 0 });
export const saveStats = (s: Stats) => AsyncStorage.setItem(KEYS.stats, JSON.stringify(s));

function galleryDir(): Directory {
  const dir = new Directory(Paths.document, 'gallery');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export async function loadGallery(): Promise<SavedPhoto[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.gallery);
    const list: SavedPhoto[] = raw ? JSON.parse(raw) : [];
    // drop entries whose file vanished (e.g. OS cleanup)
    const dir = galleryDir();
    return list
      .map((p) => ({ ...p, uri: new File(dir, `${p.id}.jpg`).uri }))
      .filter((p) => new File(p.uri).exists);
  } catch {
    return [];
  }
}

export async function persistGallery(list: SavedPhoto[]) {
  await AsyncStorage.setItem(KEYS.gallery, JSON.stringify(list));
}

/** Copies an accepted image into app-private storage. */
export async function copyIntoGallery(sourceUri: string, id: string): Promise<string> {
  const dest = new File(galleryDir(), `${id}.jpg`);
  if (dest.exists) dest.delete();
  new File(sourceUri).copy(dest);
  return dest.uri;
}

export function deleteGalleryFile(id: string) {
  try {
    const f = new File(galleryDir(), `${id}.jpg`);
    if (f.exists) f.delete();
  } catch {
    // ignore
  }
}
